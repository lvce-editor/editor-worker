import { afterEach, beforeEach, expect, jest, test } from '@jest/globals'
import { WidgetId } from '@lvce-editor/constants'
import * as EditorStates from '../src/parts/EditorStates/EditorStates.ts'
import * as WidgetRevision from '../src/parts/WidgetRevision/WidgetRevision.ts'

const loadHoverContent = jest.fn<(...args: any[]) => Promise<any>>()

jest.unstable_mockModule('../src/parts/LoadHoverContent/LoadHoverContent.ts', () => ({
  loadHoverContent,
}))

jest.unstable_mockModule('../src/parts/UpdateDerivedState/UpdateDerivedState.ts', () => ({
  updateDerivedState: async (_oldEditor: any, newEditor: any) => newEditor,
}))

const { showHover } = await import('../src/parts/EditorCommand/EditorCommandShowHover.ts')
const { wrapDeferredCommand } = await import('../src/parts/WrapRpcCommands/WrapRpcCommands.ts')

const uid = 1
const showHoverCommand = wrapDeferredCommand(showHover)

const openHover = {
  id: WidgetId.Hover,
  newState: { documentation: 'open hover', editorUid: uid, uid: 2 },
  oldState: { documentation: 'open hover', editorUid: uid, uid: 2 },
}

const createEditor = (widgets: readonly any[]): any => ({
  lines: ['const value = 1'],
  selections: new Uint32Array([0, 0, 0, 0]),
  uid,
  widgets,
})

const getEditor = (): any => EditorStates.get(uid).newState

const getHoverTexts = (): readonly string[] => getEditor().widgets.map((widget: any) => widget.newState.documentation)

beforeEach(() => {
  EditorStates.clear()
  WidgetRevision.reset()
  loadHoverContent.mockReset()
})

afterEach(() => {
  EditorStates.clear()
})

// Starts a hover request and returns a function that answers it.
const startRequest = async (editor: any): Promise<(documentation: string) => Promise<void>> => {
  EditorStates.set(uid, editor, editor)
  const started = Promise.withResolvers<void>()
  const answer = Promise.withResolvers<string>()
  loadHoverContent.mockImplementationOnce(async (state) => {
    started.resolve()
    const documentation = await answer.promise
    // eslint-disable-next-line virtual-dom/no-stale-state-after-await -- the same as the real function
    return { ...state, documentation }
  })
  const finished = Promise.withResolvers<void>()
  const run = async (): Promise<void> => {
    await showHoverCommand(uid)
    finished.resolve()
  }
  void run()
  await started.promise
  return async (documentation) => {
    answer.resolve(documentation)
    await finished.promise
  }
}

const cases: readonly [string, readonly any[]][] = [
  ['no hover is open', []],
  ['a hover is open', [openHover]],
]

test.each(cases)('shows the result when nothing changed and %s', async (_name, widgets) => {
  const answerRequest = await startRequest(createEditor(widgets))

  await answerRequest('new hover')

  expect(getHoverTexts()).toStrictEqual(['new hover'])
})

test.each(cases)('discards a late result after the cursor moved and %s', async (_name, widgets) => {
  const answerRequest = await startRequest(createEditor(widgets))
  const movedEditor = { ...getEditor(), selections: new Uint32Array([0, 5, 0, 5]) }
  EditorStates.set(uid, movedEditor, movedEditor)

  await answerRequest('late hover')

  expect(getEditor()).toBe(movedEditor)
})

test.each(cases)('discards a late result after the text was edited and %s', async (_name, widgets) => {
  const answerRequest = await startRequest(createEditor(widgets))
  const editedEditor = { ...getEditor(), lines: ['let value = 1'] }
  EditorStates.set(uid, editedEditor, editedEditor)

  await answerRequest('late hover')

  expect(getEditor()).toBe(editedEditor)
})

test.each(cases)('discards a late result after a newer hover request and %s', async (_name, widgets) => {
  const answerRequest = await startRequest(createEditor(widgets))
  loadHoverContent.mockImplementationOnce(async (state) => ({ ...state, documentation: 'newer hover' }))
  await showHoverCommand(uid, { columnIndex: 6, rowIndex: 0 })

  await answerRequest('late hover')

  expect(getHoverTexts()).toStrictEqual(['newer hover'])
})
