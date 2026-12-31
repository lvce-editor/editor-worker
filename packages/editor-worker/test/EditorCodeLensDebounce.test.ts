import { afterEach, beforeEach, expect, jest, test } from '@jest/globals'

const invoke = jest.fn<(...args: any[]) => Promise<any>>()
const rendererInvoke = jest.fn<(...args: any[]) => Promise<any>>()
jest.unstable_mockModule('../src/parts/ApplicationExtensionRpc/ApplicationExtensionRpc.ts', () => ({ invoke }))
jest.unstable_mockModule('../src/parts/RendererWorker/RendererWorker.ts', () => ({ invoke: rendererInvoke }))
const { createEditor2 } = await import('../src/parts/CreateEditor2/CreateEditor2.ts')
const { disposeEditor } = await import('../src/parts/DisposeEditor/DisposeEditor.ts')
const ActivateCodeLens = await import('../src/parts/EditorCodeLens/ActivateCodeLens.ts')
const EditorStates = await import('../src/parts/EditorStates/EditorStates.ts')
const EditorCodeLens = await import('../src/parts/EditorCodeLens/EditorCodeLens.ts')

const created: number[] = []

beforeEach(() => {
  jest.useFakeTimers()
  invoke.mockReset()
  invoke.mockResolvedValue([])
  rendererInvoke.mockReset()
  rendererInvoke.mockResolvedValue(undefined)
})

afterEach(async () => {
  for (const id of created.splice(0)) {
    await disposeEditor(id)
  }
  jest.useRealTimers()
})

const create = (id: number, codeLensDelay = 500) => {
  createEditor2(id, 'memfs:///package.json', 0, 0, 100, 100, 1, 'one\ntwo\nthree')
  created.push(id)
  const old = EditorStates.get(id).newState
  const next = { ...old, codeLensDelay, codeLensEnabled: true, initial: false, lines: ['one', 'two', 'three'] }
  EditorStates.set(id, old, next)
  return EditorStates.get(id).newState
}

// Mirrors the derived state update that edit commands run before requesting code lenses.
const edit = (id: number, lines: string[]) => {
  const old = EditorStates.get(id).newState
  const next = { ...old, lines }
  EditorStates.set(id, old, next)
  EditorCodeLens.requestIfChanged(old, next)
}

const lensResult = (label: string) => [
  {
    extensionId: 'builtin.version-lens',
    lenses: [{ label, rowIndex: 1 }],
    providerId: 'version-lens',
  },
]

const queryCount = () => invoke.mock.calls.filter(([, method]) => method === 'Extensions.executeCodeLensProviders').length

const loadRows = async (id: number) => {
  invoke.mockResolvedValueOnce(lensResult('latest 22.50.0'))
  await EditorCodeLens.refreshCodeLensAll()
  return EditorStates.get(id).newState.codeLensRows
}

test('a burst of text edits queries the providers once, after typing has paused for the default delay', async () => {
  const editor = create(9301)
  await loadRows(editor.id)
  invoke.mockClear()

  edit(editor.id, ['one', 'tw', 'three'])
  jest.advanceTimersByTime(300)
  edit(editor.id, ['one', 't', 'three'])
  jest.advanceTimersByTime(300)
  edit(editor.id, ['one', 'latest', 'three'])
  expect(queryCount()).toBe(0)

  jest.advanceTimersByTime(499)
  expect(queryCount()).toBe(0)
  jest.advanceTimersByTime(1)
  expect(queryCount()).toBe(1)
  expect(invoke).toHaveBeenCalledWith(undefined, 'Extensions.executeCodeLensProviders', expect.objectContaining({ text: 'one\nlatest\nthree' }))
})

test('lens rows stay in place while typing and an empty result after the delay clears them', async () => {
  const editor = create(9302)
  const rows = await loadRows(editor.id)
  expect(Object.keys(rows ?? {})).toStrictEqual(['1'])
  invoke.mockClear()

  edit(editor.id, ['one', 'two-x', 'three'])
  expect(EditorStates.get(editor.id).newState.codeLensRows).toBe(rows)
  expect(EditorCodeLens.hasPendingRequest(editor.id)).toBe(true)

  invoke.mockResolvedValueOnce([])
  jest.advanceTimersByTime(500)
  await jest.runOnlyPendingTimersAsync()
  expect(Object.keys(EditorStates.get(editor.id).newState.codeLensRows ?? {})).toStrictEqual([])
  expect(EditorCodeLens.hasPendingRequest(editor.id)).toBe(false)
})

test('the code lens delay setting is honored', async () => {
  const editor = create(9303, 1000)
  invoke.mockClear()
  edit(editor.id, ['one', 'two-x', 'three'])
  jest.advanceTimersByTime(999)
  expect(queryCount()).toBe(0)
  jest.advanceTimersByTime(1)
  expect(queryCount()).toBe(1)
})

test('replacing the document queries at once and drops the pending query of the old text', async () => {
  const editor = create(9304)
  invoke.mockClear()
  edit(editor.id, ['one', 'two-x', 'three'])
  const old = EditorStates.get(editor.id).newState
  const next = { ...old, uri: 'memfs:///other.json' }
  EditorStates.set(editor.id, old, next)
  EditorCodeLens.requestIfChanged(old, next)
  expect(queryCount()).toBe(1)
  expect(EditorCodeLens.hasPendingRequest(editor.id)).toBe(false)

  jest.advanceTimersByTime(1000)
  expect(queryCount()).toBe(1)
})

test('disposing the editor cancels the pending query', async () => {
  const editor = create(9305)
  invoke.mockClear()
  edit(editor.id, ['one', 'two-x', 'three'])
  await disposeEditor(editor.id)
  created.splice(created.indexOf(editor.id), 1)
  jest.advanceTimersByTime(1000)
  expect(queryCount()).toBe(0)
  expect(EditorCodeLens.hasPendingRequest(editor.id)).toBe(false)
})

test('a lens click is ignored while the rows kept for an older text are waiting for an update', async () => {
  const editor = create(9306)
  await loadRows(editor.id)
  const rows = EditorStates.get(editor.id).newState.codeLensRows ?? {}
  const lens = rows[1][0]
  edit(editor.id, ['one', 'two-x', 'three'])
  invoke.mockClear()

  const state = EditorStates.get(editor.id).newState
  const result = await ActivateCodeLens.activateCodeLens(state, '1', String(lens.id))
  expect(result).toBe(state)
  expect(invoke).not.toHaveBeenCalledWith(
    undefined,
    'Extensions.resolveCodeLens',
    expect.anything(),
    expect.anything(),
    expect.anything(),
    expect.anything(),
  )
})
