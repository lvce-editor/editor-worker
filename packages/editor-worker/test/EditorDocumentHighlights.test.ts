import { afterEach, beforeEach, expect, jest, test } from '@jest/globals'

const getDocumentHighlights = jest.fn<(editor: any, offset: number) => Promise<readonly any[]>>()
const rendererInvoke = jest.fn(async (..._args: readonly unknown[]) => undefined)

jest.unstable_mockModule('../src/parts/GetDocumentHighlights/GetDocumentHighlights.ts', () => ({ getDocumentHighlights }))
jest.unstable_mockModule('../src/parts/RendererWorker/RendererWorker.ts', () => ({ invoke: rendererInvoke }))
jest.unstable_mockModule('../src/parts/UpdateDerivedState/UpdateDerivedState.ts', () => ({
  updateDerivedState: async (oldState: any, newState: any) => newState,
}))

const EditorDocumentHighlights = await import('../src/parts/EditorDocumentHighlights/EditorDocumentHighlights.ts')
const EditorStates = await import('../src/parts/EditorStates/EditorStates.ts')

const uid = 7101
const highlight = { endColumnIndex: 4, endRowIndex: 0, kind: 'text', startColumnIndex: 1, startRowIndex: 0 }

const createEditor = (overrides: any = {}): any => ({
  documentHighlightsEnabled: true,
  initial: false,
  lines: ['<div></div>'],
  selections: new Uint32Array([0, 2, 0, 2]),
  uid,
  uri: '/test.html',
  ...overrides,
})

const flush = async (): Promise<void> => {
  for (let i = 0; i < 10; i++) {
    await Promise.resolve()
  }
}

beforeEach(() => {
  jest.useFakeTimers()
  getDocumentHighlights.mockReset()
  rendererInvoke.mockClear()
})

afterEach(() => {
  EditorDocumentHighlights.cancel(uid)
  EditorStates.dispose(uid)
  jest.useRealTimers()
})

test('requests highlights after a debounce and renders them', async () => {
  getDocumentHighlights.mockResolvedValue([highlight])
  const oldState = createEditor({ selections: new Uint32Array([0, 0, 0, 0]) })
  const newState = createEditor()
  EditorStates.set(uid, oldState, newState)

  EditorDocumentHighlights.scheduleIfChanged(oldState, newState)
  expect(getDocumentHighlights).not.toHaveBeenCalled()
  await jest.advanceTimersByTimeAsync(EditorDocumentHighlights.documentHighlightDelay)
  await flush()

  expect(getDocumentHighlights).toHaveBeenCalledTimes(1)
  expect(getDocumentHighlights).toHaveBeenCalledWith(newState, 2)
  expect(EditorStates.get(uid).newState.documentHighlights).toStrictEqual([highlight])
  expect(rendererInvoke).toHaveBeenCalledWith('Editor.renderPending', uid)
})

test('clamps a cursor past the end of the line to the line end', async () => {
  getDocumentHighlights.mockResolvedValue([])
  const oldState = createEditor()
  const newState = createEditor({ lines: ['<div>', '</div>'], selections: new Uint32Array([0, 20, 0, 20]) })
  EditorStates.set(uid, oldState, newState)

  EditorDocumentHighlights.scheduleIfChanged(oldState, newState)
  await jest.advanceTimersByTimeAsync(EditorDocumentHighlights.documentHighlightDelay)
  await flush()

  expect(getDocumentHighlights).toHaveBeenCalledWith(newState, 5)
})

test('debounces rapid cursor movement into one request', async () => {
  getDocumentHighlights.mockResolvedValue([])
  const first = createEditor({ selections: new Uint32Array([0, 1, 0, 1]) })
  const second = createEditor({ selections: new Uint32Array([0, 2, 0, 2]) })
  const third = createEditor({ selections: new Uint32Array([0, 3, 0, 3]) })
  EditorStates.set(uid, third, third)

  EditorDocumentHighlights.scheduleIfChanged(first, second)
  await jest.advanceTimersByTimeAsync(EditorDocumentHighlights.documentHighlightDelay / 2)
  EditorDocumentHighlights.scheduleIfChanged(second, third)
  await jest.advanceTimersByTimeAsync(EditorDocumentHighlights.documentHighlightDelay)
  await flush()

  expect(getDocumentHighlights).toHaveBeenCalledTimes(1)
  expect(getDocumentHighlights).toHaveBeenCalledWith(third, 3)
  expect(rendererInvoke).not.toHaveBeenCalled()
})

test('discards results when the cursor moved while the provider was running', async () => {
  const { promise, resolve } = Promise.withResolvers<readonly any[]>()
  getDocumentHighlights.mockReturnValue(promise)
  const oldState = createEditor({ selections: new Uint32Array([0, 0, 0, 0]) })
  const newState = createEditor()
  EditorStates.set(uid, oldState, newState)

  EditorDocumentHighlights.scheduleIfChanged(oldState, newState)
  await jest.advanceTimersByTimeAsync(EditorDocumentHighlights.documentHighlightDelay)
  const moved = createEditor({ selections: new Uint32Array([0, 8, 0, 8]) })
  EditorStates.set(uid, newState, moved)
  resolve([highlight])
  await flush()

  expect(EditorStates.get(uid).newState).toBe(moved)
  expect(rendererInvoke).not.toHaveBeenCalled()
})

test('discards results when the document changed while the provider was running', async () => {
  const { promise, resolve } = Promise.withResolvers<readonly any[]>()
  getDocumentHighlights.mockReturnValue(promise)
  const oldState = createEditor({ selections: new Uint32Array([0, 0, 0, 0]) })
  const newState = createEditor()
  EditorStates.set(uid, oldState, newState)

  EditorDocumentHighlights.scheduleIfChanged(oldState, newState)
  await jest.advanceTimersByTimeAsync(EditorDocumentHighlights.documentHighlightDelay)
  const edited = createEditor({ lines: ['<dXiv></div>'] })
  EditorStates.set(uid, newState, edited)
  resolve([highlight])
  await flush()

  expect(EditorStates.get(uid).newState).toBe(edited)
  expect(rendererInvoke).not.toHaveBeenCalled()
})

test('does not request highlights for selections, multiple cursors or when disabled', async () => {
  const oldState = createEditor({ selections: new Uint32Array([0, 0, 0, 0]) })
  for (const newState of [
    createEditor({ selections: new Uint32Array([0, 1, 0, 3]) }),
    createEditor({ selections: new Uint32Array([0, 1, 0, 1, 0, 5, 0, 5]) }),
    createEditor({ documentHighlightsEnabled: false }),
    createEditor({ largeFile: true }),
  ]) {
    EditorStates.set(uid, oldState, newState)
    EditorDocumentHighlights.scheduleIfChanged(oldState, newState)
  }
  await jest.advanceTimersByTimeAsync(EditorDocumentHighlights.documentHighlightDelay)

  expect(getDocumentHighlights).not.toHaveBeenCalled()
})

test('does not request highlights when neither cursor nor document changed', async () => {
  const state = createEditor()
  EditorStates.set(uid, state, state)

  EditorDocumentHighlights.scheduleIfChanged(state, { ...state, focused: true })
  await jest.advanceTimersByTimeAsync(EditorDocumentHighlights.documentHighlightDelay)

  expect(getDocumentHighlights).not.toHaveBeenCalled()
})

test('cancel drops a pending request', async () => {
  const oldState = createEditor({ selections: new Uint32Array([0, 0, 0, 0]) })
  const newState = createEditor()
  EditorStates.set(uid, oldState, newState)

  EditorDocumentHighlights.scheduleIfChanged(oldState, newState)
  EditorDocumentHighlights.cancel(uid)
  await jest.advanceTimersByTimeAsync(EditorDocumentHighlights.documentHighlightDelay)

  expect(getDocumentHighlights).not.toHaveBeenCalled()
})
