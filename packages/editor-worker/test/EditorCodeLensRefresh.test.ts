import { afterEach, beforeEach, expect, jest, test } from '@jest/globals'

const invoke = jest.fn<(...args: any[]) => Promise<any>>()
const rendererInvoke = jest.fn<(...args: any[]) => Promise<any>>()
jest.unstable_mockModule('../src/parts/ApplicationExtensionRpc/ApplicationExtensionRpc.ts', () => ({ invoke }))
jest.unstable_mockModule('../src/parts/RendererWorker/RendererWorker.ts', () => ({ invoke: rendererInvoke }))
const { createEditor2 } = await import('../src/parts/CreateEditor2/CreateEditor2.ts')
const { disposeEditor } = await import('../src/parts/DisposeEditor/DisposeEditor.ts')
const EditorStates = await import('../src/parts/EditorStates/EditorStates.ts')
const EditorCodeLens = await import('../src/parts/EditorCodeLens/EditorCodeLens.ts')

const created: number[] = []

// Lets the fire-and-forget request settle without real timers.
const flush = async () => {
  for (let i = 0; i < 10; i++) {
    await Promise.resolve()
  }
}

beforeEach(() => {
  invoke.mockReset()
  invoke.mockResolvedValue([])
  rendererInvoke.mockReset()
  rendererInvoke.mockResolvedValue(undefined)
})

afterEach(async () => {
  for (const id of created.splice(0)) {
    await disposeEditor(id)
  }
})

const create = (id: number) => {
  createEditor2(id, 'memfs:///package.json', 0, 0, 100, 100, 1, 'one\ntwo\nthree')
  created.push(id)
  const old = EditorStates.get(id).newState
  const next = { ...old, codeLensEnabled: true, initial: false, lines: ['one', 'two', 'three'] }
  EditorStates.set(id, old, next)
  return EditorStates.get(id).newState
}

const lensResult = (label: string) => [
  {
    extensionId: 'builtin.version-lens',
    lenses: [{ label, rowIndex: 1 }],
    providerId: 'version-lens',
  },
]

test('refreshCodeLensAll clears stale rows when providers now return an empty result', async () => {
  const editor = create(9201)
  invoke.mockResolvedValueOnce(lensResult('latest 22.50.0'))
  await EditorCodeLens.refreshCodeLensAll()
  expect(Object.keys(EditorStates.get(editor.id).newState.codeLensRows ?? {})).toStrictEqual(['1'])

  invoke.mockResolvedValueOnce([])
  await EditorCodeLens.refreshCodeLensAll()
  expect(Object.keys(EditorStates.get(editor.id).newState.codeLensRows ?? {})).toStrictEqual([])
  expect(rendererInvoke).toHaveBeenLastCalledWith('Editor.renderPending', editor.id)
})

test('refreshCodeLensAll replaces rows with the current provider result', async () => {
  const editor = create(9202)
  invoke.mockResolvedValueOnce(lensResult('latest 22.50.0'))
  await EditorCodeLens.refreshCodeLensAll()
  invoke.mockResolvedValueOnce(lensResult('latest 23.0.0'))
  await EditorCodeLens.refreshCodeLensAll()
  const rows = EditorStates.get(editor.id).newState.codeLensRows ?? {}
  expect(rows[1]?.map((lens) => lens.label)).toStrictEqual(['latest 23.0.0'])
  expect(invoke).toHaveBeenLastCalledWith(undefined, 'Extensions.executeCodeLensProviders', expect.objectContaining({ documentId: editor.id }))
})

test('refreshCodeLensAll skips editors without code lenses enabled', async () => {
  const editor = create(9203)
  const old = EditorStates.get(editor.id).newState
  EditorStates.set(editor.id, old, { ...old, codeLensEnabled: false })
  await EditorCodeLens.refreshCodeLensAll()
  expect(invoke).not.toHaveBeenCalled()
})

test('refreshCodeLensAll does not render when an empty result has nothing to clear', async () => {
  const editor = create(9205)
  await EditorCodeLens.refreshCodeLensAll()
  expect(invoke).toHaveBeenCalledTimes(1)
  expect(rendererInvoke).not.toHaveBeenCalled()
  expect(EditorStates.get(editor.id).newState.codeLensRows).toBeUndefined()
})

test('ordinary document requests keep existing rows on an empty result', async () => {
  const editor = create(9204)
  invoke.mockResolvedValueOnce(lensResult('latest 22.50.0'))
  await EditorCodeLens.refreshCodeLensAll()

  const current = EditorStates.get(editor.id).newState
  invoke.mockResolvedValueOnce([])
  EditorCodeLens.requestIfChanged({ ...current, codeLensEnabled: false }, current)
  await flush()
  await flush()
  expect(invoke).toHaveBeenCalledTimes(2)
  expect(Object.keys(EditorStates.get(editor.id).newState.codeLensRows ?? {})).toStrictEqual(['1'])
})

test('refreshCodeLensAll keeps unchanged lenses, so that a click on a displayed lens still finds its action', async () => {
  const editor = create(9206)
  invoke.mockResolvedValueOnce(lensResult('latest 22.50.0'))
  await EditorCodeLens.refreshCodeLensAll()
  const rows = EditorStates.get(editor.id).newState.codeLensRows
  invoke.mockResolvedValueOnce(lensResult('latest 22.50.0'))
  await EditorCodeLens.refreshCodeLensAll()
  expect(EditorStates.get(editor.id).newState.codeLensRows).toBe(rows)
  expect(rendererInvoke).toHaveBeenCalledTimes(1)
})

test('refreshCodeLensAll replaces a lens with the same label in a different row', async () => {
  const editor = create(9207)
  const [result] = lensResult('latest 22.50.0')
  invoke.mockResolvedValueOnce([result])
  await EditorCodeLens.refreshCodeLensAll()
  invoke.mockResolvedValueOnce([{ ...result, lenses: [{ label: 'latest 22.50.0', rowIndex: 2 }] }])
  await EditorCodeLens.refreshCodeLensAll()
  expect(Object.keys(EditorStates.get(editor.id).newState.codeLensRows ?? {})).toStrictEqual(['2'])
})
