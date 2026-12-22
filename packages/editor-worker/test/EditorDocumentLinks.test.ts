import { afterEach, beforeEach, expect, jest, test } from '@jest/globals'
import { ExtensionManagementWorker, RendererWorker } from '@lvce-editor/rpc-registry'
import * as DecorationType from '../src/parts/DecorationType/DecorationType.ts'
import * as EditorStates from '../src/parts/EditorStates/EditorStates.ts'

const updateDerivedState = jest.fn(async (_oldState: any, newState: any) => newState)

jest.unstable_mockModule('../src/parts/UpdateDerivedState/UpdateDerivedState.ts', () => ({
  updateDerivedState,
}))

const EditorDocumentLinks = await import('../src/parts/EditorDocumentLinks/EditorDocumentLinks.ts')

const lifecycle = {}

const createEditor = (lines: readonly string[]): any => ({
  decorations: [],
  id: 1,
  initial: false,
  languageId: 'html',
  lifecycle,
  lines,
  uid: 1,
  uri: '/test/index.html',
})

const providerResult = [{ endOffset: 19, startOffset: 9, target: '/test/other.html' }]

beforeEach(() => {
  updateDerivedState.mockImplementation(async (_oldState: any, newState: any) => newState)
})

afterEach(() => {
  jest.useRealTimers()
  EditorDocumentLinks.clear(1)
  EditorStates.dispose(1)
})

test('request - stores provider links and link decorations', async () => {
  using _extensionRpc = ExtensionManagementWorker.registerMockRpc({
    'Extensions.executeLanguageProvider': async () => ({ found: true, result: providerResult }),
  })
  using rendererRpc = RendererWorker.registerMockRpc({
    'Editor.renderPending': async () => undefined,
  })
  const editor = createEditor(['<a href="other.html">'])
  EditorStates.set(1, editor, editor)

  await EditorDocumentLinks.request(editor)

  const { newState } = EditorStates.get(1)
  expect(newState.documentLinks).toStrictEqual([{ columnIndex: 9, endColumnIndex: 19, endRowIndex: 0, rowIndex: 0, target: '/test/other.html' }])
  expect(newState.decorations).toStrictEqual([9, 10, DecorationType.Link, 0])
  expect(rendererRpc.invocations).toStrictEqual([['Editor.renderPending', 1]])
})

test('request - discards links for a changed document', async () => {
  const provider = Promise.withResolvers<any>()
  const requested = Promise.withResolvers<void>()
  using _extensionRpc = ExtensionManagementWorker.registerMockRpc({
    'Extensions.executeLanguageProvider': async () => {
      requested.resolve()
      return provider.promise
    },
  })
  using rendererRpc = RendererWorker.registerMockRpc({
    'Editor.renderPending': async () => undefined,
  })
  const editor = createEditor(['<a href="other.html">'])
  EditorStates.set(1, editor, editor)

  const request = EditorDocumentLinks.request(editor)
  await requested.promise
  const changed = createEditor(['x<a href="other.html">'])
  EditorStates.set(1, changed, changed)
  provider.resolve({ found: true, result: providerResult })
  await request

  expect(EditorStates.get(1).newState.documentLinks).toBeUndefined()
  expect(rendererRpc.invocations).toStrictEqual([])
})

test('request - does not render when there are no links', async () => {
  using _extensionRpc = ExtensionManagementWorker.registerMockRpc({
    'Extensions.executeLanguageProvider': async () => ({ found: false }),
  })
  using rendererRpc = RendererWorker.registerMockRpc({})
  const editor = createEditor(['abc'])
  EditorStates.set(1, editor, editor)

  await EditorDocumentLinks.request(editor)

  expect(rendererRpc.invocations).toStrictEqual([])
})

test('requestIfChanged - debounces requests after edits', async () => {
  jest.useFakeTimers()
  using extensionRpc = ExtensionManagementWorker.registerMockRpc({
    'Extensions.executeLanguageProvider': async () => ({ found: true, result: [] }),
  })
  const editor1 = createEditor(['a'])
  const editor2 = createEditor(['ab'])
  const editor3 = createEditor(['abc'])
  EditorStates.set(1, editor3, editor3)

  EditorDocumentLinks.requestIfChanged(editor1, editor2)
  EditorDocumentLinks.requestIfChanged(editor2, editor3)
  EditorDocumentLinks.requestIfChanged(editor3, { ...editor3, deltaY: 10 })
  jest.advanceTimersByTime(EditorDocumentLinks.documentLinksDelay - 1)
  expect(extensionRpc.invocations).toStrictEqual([])
  jest.advanceTimersByTime(1)

  expect(extensionRpc.invocations).toHaveLength(1)
  expect(extensionRpc.invocations[0][3].text).toBe('abc')
})

test('requestIfChanged - skips large files', () => {
  jest.useFakeTimers()
  using extensionRpc = ExtensionManagementWorker.registerMockRpc({})
  const editor = { ...createEditor(['a']), largeFile: true }
  EditorStates.set(1, editor, editor)

  EditorDocumentLinks.requestIfChanged({ ...editor, initial: true }, editor)
  jest.runAllTimers()

  expect(extensionRpc.invocations).toStrictEqual([])
})
