import { afterEach, beforeEach, expect, jest, test } from '@jest/globals'
import { ExtensionManagementWorker, RendererWorker } from '@lvce-editor/rpc-registry'
import * as EditorLightBulb from '../src/parts/EditorLightBulb/EditorLightBulb.ts'
import * as EditorStates from '../src/parts/EditorStates/EditorStates.ts'

const uid = 7201
const lines = ['const value = 1']
const action = { kind: 'quickfix', name: "Fix 'semi' problem" }

const createEditor = (columnIndex: number, overrides: any = {}): any => ({
  diagnostics: [{ columnIndex: 2, endColumnIndex: 8, endRowIndex: 0, message: 'problem', rowIndex: 0, type: 'error', uri: '/test.ts' }],
  initial: false,
  languageId: 'typescript',
  lightBulbRowIndex: -1,
  lines,
  selections: new Uint32Array([0, columnIndex, 0, columnIndex]),
  uid,
  uri: '/test.ts',
  ...overrides,
})

const executeCodeActionProviders = jest.fn<(document: any, offset: number) => Promise<readonly any[]>>()
const renderPending = jest.fn(async (_uid: number) => undefined)
const rpcs: Disposable[] = []

const move = (oldState: any, newState: any): void => {
  EditorStates.set(uid, oldState, newState)
  EditorLightBulb.scheduleIfChanged(oldState, newState)
}

const settle = (): Promise<void> => jest.advanceTimersByTimeAsync(EditorLightBulb.lightBulbDelay)

beforeEach(() => {
  jest.useFakeTimers()
  executeCodeActionProviders.mockReset()
  renderPending.mockClear()
  rpcs.push(
    ExtensionManagementWorker.registerMockRpc({ 'Extensions.executeCodeActionProviders': executeCodeActionProviders }),
    RendererWorker.registerMockRpc({ 'Editor.renderPending': renderPending }),
  )
})

afterEach(() => {
  EditorLightBulb.dispose(uid)
  EditorStates.dispose(uid)
  for (const rpc of rpcs.splice(0)) {
    rpc[Symbol.dispose]()
  }
  jest.useRealTimers()
})

test('shows the light bulb after the cursor settles on a fixable diagnostic', async () => {
  executeCodeActionProviders.mockResolvedValue([action])
  move(createEditor(0), createEditor(3))
  expect(executeCodeActionProviders).not.toHaveBeenCalled()
  await settle()
  expect(executeCodeActionProviders).toHaveBeenCalledTimes(1)
  expect(EditorStates.get(uid).newState.lightBulbRowIndex).toBe(0)
  expect(renderPending).toHaveBeenCalledWith(uid)
})

test('hides a retained light bulb when the new position has no code action', async () => {
  executeCodeActionProviders.mockResolvedValue([])
  move(createEditor(3, { lightBulbRowIndex: 0 }), createEditor(4, { lightBulbRowIndex: 0 }))
  await settle()
  expect(EditorStates.get(uid).newState.lightBulbRowIndex).toBe(-1)
  expect(renderPending).toHaveBeenCalledTimes(1)
})

test('does not query providers without a diagnostic at the cursor or while text changes', async () => {
  move(createEditor(0), createEditor(1))
  await settle()
  move(createEditor(3), createEditor(4, { lines: ['const value = 12'] }))
  await settle()
  expect(executeCodeActionProviders).not.toHaveBeenCalled()
})

test('runs one request at a time and coalesces cursor moves to the latest position', async () => {
  const first = Promise.withResolvers<readonly any[]>()
  executeCodeActionProviders.mockReturnValueOnce(first.promise).mockResolvedValue([action])
  let state = createEditor(2)
  for (const columnIndex of [3, 4, 5, 6]) {
    const next = createEditor(columnIndex)
    move(state, next)
    await settle()
    state = next
  }
  expect(executeCodeActionProviders).toHaveBeenCalledTimes(1)
  first.resolve([action])
  await settle()
  expect(executeCodeActionProviders.mock.calls.map(([, offset]) => offset)).toStrictEqual([3, 6])
  expect(EditorStates.get(uid).newState.lightBulbRowIndex).toBe(0)
  expect(renderPending).toHaveBeenCalledTimes(1)
})

test('discards a result after an edit and does not restore the light bulb of a disposed editor', async () => {
  const pending = Promise.withResolvers<readonly any[]>()
  executeCodeActionProviders.mockReturnValue(pending.promise)
  const editor = createEditor(3)
  move(createEditor(0), editor)
  await settle()
  const edited = createEditor(3, { lines: ['const value = 12'] })
  move(editor, edited)
  pending.resolve([action])
  await settle()
  expect(EditorStates.get(uid).newState).toBe(edited)
  EditorLightBulb.dispose(uid)
  EditorStates.dispose(uid)
  await settle()
  expect(renderPending).not.toHaveBeenCalled()
  expect(executeCodeActionProviders).toHaveBeenCalledTimes(1)
})
