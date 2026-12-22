import { afterEach, beforeEach, expect, jest, test } from '@jest/globals'
import { ExtensionManagementWorker, remove, RendererWorker, RpcId } from '@lvce-editor/rpc-registry'
import { editorDiagnosticEffect } from '../src/parts/EditorDiagnosticEffect/EditorDiagnosticEffect.ts'
import * as EditorStates from '../src/parts/EditorStates/EditorStates.ts'
import {
  clearDiagnosticRequestState,
  diagnosticsDelay,
  scheduleDiagnostics,
  setDiagnostics,
  waitForDiagnostics,
} from '../src/parts/UpdateDiagnostics/UpdateDiagnostics.ts'

const requestedTexts: string[] = []

const registerMocks = (): void => {
  const rpc = ExtensionManagementWorker.registerMockRpc({
    'Extensions.streamDiagnosticProvider': async (textDocument: any, port: MessagePort) => {
      requestedTexts.push(textDocument.text)
      port.postMessage({ providerCount: 0, providerIds: [], type: 'providers' })
      port.postMessage({ type: 'done' })
      return undefined
    },
  })
  ;(rpc as any).invokeAndTransfer = (method: string, ...params: readonly unknown[]) => (rpc as any).invoke(method, ...params)
  RendererWorker.registerMockRpc({
    'Editor.renderPending': async () => undefined,
    'ExtensionHostSourceControl.getEnabledProviderIds': async () => [],
    'Layout.handleDiagnosticsChange': async () => undefined,
  })
}

const createEditor = (text: string): any => ({
  diagnostics: [],
  diagnosticsEnabled: true,
  id: 1,
  languageId: 'typescript',
  lines: [text],
  uri: '/test.ts',
})

beforeEach(() => {
  requestedTexts.length = 0
  registerMocks()
  jest.useFakeTimers()
})

afterEach(() => {
  jest.useRealTimers()
  for (const key of EditorStates.getKeys()) {
    clearDiagnosticRequestState(Number(key))
    EditorStates.dispose(Number(key))
  }
  remove(RpcId.ExtensionManagementWorker)
  remove(RpcId.RendererWorker)
})

test('typing requests diagnostics once for the latest text after typing pauses', async () => {
  let editor = createEditor('')
  EditorStates.set(1, editor, editor)
  for (const text of ['l', 'lo', 'lor', 'lore', 'lorem']) {
    const next = { ...editor, lines: [text] }
    EditorStates.set(1, editor, next)
    editorDiagnosticEffect.schedule(editor, next)
    editor = next
    await jest.advanceTimersByTimeAsync(20)
  }
  expect(requestedTexts).toStrictEqual([])
  await jest.advanceTimersByTimeAsync(diagnosticsDelay)
  expect(requestedTexts).toStrictEqual(['lorem'])
})

test('a language mode change requests diagnostics immediately and cancels a pending request', async () => {
  const editor = createEditor('a')
  const edited = { ...editor, lines: ['ab'] }
  const typescriptReact = { ...edited, languageId: 'typescriptreact' }
  EditorStates.set(1, editor, edited)
  editorDiagnosticEffect.schedule(editor, edited)
  EditorStates.set(1, editor, typescriptReact)
  editorDiagnosticEffect.schedule(edited, typescriptReact)
  await jest.advanceTimersByTimeAsync(0)
  expect(requestedTexts).toStrictEqual(['ab'])
  await jest.advanceTimersByTimeAsync(diagnosticsDelay)
  expect(requestedTexts).toStrictEqual(['ab'])
})

test('closing the editor cancels a pending request', async () => {
  const editor = createEditor('a')
  EditorStates.set(1, editor, editor)
  scheduleDiagnostics(editor)
  clearDiagnosticRequestState(1)
  await jest.advanceTimersByTimeAsync(diagnosticsDelay)
  expect(requestedTexts).toStrictEqual([])
})

test('a pending request is skipped when the editor is replaced', async () => {
  const editor = { ...createEditor('a'), lifecycle: {} }
  EditorStates.set(1, editor, editor)
  scheduleDiagnostics(editor)
  const replacement = { ...editor, lifecycle: {} }
  EditorStates.set(1, replacement, replacement)
  await jest.advanceTimersByTimeAsync(diagnosticsDelay)
  expect(requestedTexts).toStrictEqual([])
})

test('waiting for diagnostics is not superseded by a pending typing request', async () => {
  const editor = createEditor('a')
  EditorStates.set(1, editor, editor)
  scheduleDiagnostics(editor)
  const waiting = waitForDiagnostics(1)
  await jest.advanceTimersByTimeAsync(diagnosticsDelay)
  await expect(waiting).resolves.toBeUndefined()
  expect(requestedTexts).toStrictEqual(['a'])
})

test('explicitly set diagnostics cancel the request scheduled by typing', async () => {
  const editor = createEditor('a')
  EditorStates.set(1, editor, editor)
  scheduleDiagnostics(editor)
  const updated = await setDiagnostics(editor, [])
  expect(updated.diagnostics).toStrictEqual([])
  await jest.advanceTimersByTimeAsync(diagnosticsDelay)
  expect(requestedTexts).toStrictEqual([])
})
