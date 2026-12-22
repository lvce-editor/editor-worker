import { expect, jest, test } from '@jest/globals'
import { WidgetId } from '@lvce-editor/constants'
import { RendererWorker } from '@lvce-editor/rpc-registry'

jest.unstable_mockModule('../src/parts/ColorPickerWorker/ColorPickerWorker.ts', () => ({
  invoke: jest.fn(),
}))

const ColorPickerWorker = await import('../src/parts/ColorPickerWorker/ColorPickerWorker.ts')
const DisposeEditor = await import('../src/parts/DisposeEditor/DisposeEditor.ts')
const EditorStates = await import('../src/parts/EditorStates/EditorStates.ts')
const RegisterWidgets = await import('../src/parts/RegisterWidgets/RegisterWidgets.ts')

RegisterWidgets.registerWidgets()

test('disposes editor widgets and state', async () => {
  const editorUid = 900_001
  const editor = {
    uid: editorUid,
    widgets: [
      {
        id: WidgetId.ColorPicker,
        newState: { uid: 900_002 },
        oldState: { uid: 900_002 },
      },
      {
        id: WidgetId.SourceAction,
        newState: { uid: 900_004 },
        oldState: { uid: 900_004 },
      },
    ],
  }
  EditorStates.set(editorUid, editor as any, editor as any)

  await expect(DisposeEditor.disposeEditor(editorUid)).resolves.toStrictEqual([['Viewlet.setWidgets', 900_001, 1, []]])
  expect(ColorPickerWorker.invoke).toHaveBeenCalledWith('ColorPicker.dispose', 900_002)
  expect(EditorStates.get(editorUid)).toBeUndefined()
})

test('does nothing when editor is already disposed', async () => {
  await expect(DisposeEditor.disposeEditor(900_003)).resolves.toStrictEqual([])
})

test('notifies the application after removing a disposed editor from problems', async () => {
  const editor = {
    applicationId: 'test-application',
    id: 900_007,
    uid: 900_007,
    uri: 'app://settings.json',
    widgets: [],
  }
  let stateWasRemovedWhenNotified = false
  using rendererWorkerRpc = RendererWorker.registerMockRpc({
    'Application.execute': async (_applicationId: string, method: string) => {
      if (method === 'Layout.handleDiagnosticsChange') {
        stateWasRemovedWhenNotified = !EditorStates.getKeys().includes(String(editor.uid))
      }
    },
  })
  EditorStates.set(editor.uid, editor as any, editor as any)

  await DisposeEditor.disposeEditor(editor.uid)

  expect(rendererWorkerRpc.invocations).toStrictEqual([
    ['Application.execute', 'test-application', 'Layout.handleDiagnosticsChange', 'app://settings.json'],
  ])
  expect(stateWasRemovedWhenNotified).toBe(true)
  expect(EditorStates.get(editor.uid)).toBeUndefined()
})

test('releases the closed editor rendered DOM and preserves other editors', async () => {
  const RenderedDoms = await import('../src/parts/RenderedDoms/RenderedDoms.ts')
  const editor = { uid: 900_005, widgets: [] }
  const otherDom = [{ text: 'still open', type: 12 }]
  EditorStates.set(editor.uid, editor as any, editor as any)
  RenderedDoms.set(editor.uid, [{ text: 'closed document', type: 12 }])
  RenderedDoms.set(900_006, otherDom)

  await DisposeEditor.disposeEditor(editor.uid)

  expect(RenderedDoms.get(editor.uid)).toBeUndefined()
  expect(RenderedDoms.get(900_006)).toBe(otherDom)
  RenderedDoms.clear()
})

test('clears editor status only for the application whose last editor closed', async () => {
  const { createMockRpc } = await import('@lvce-editor/rpc')
  const EditorListeners = await import('../src/parts/EditorListeners/EditorListeners.ts')
  const RpcRegistry = await import('../src/parts/RpcRegistry/RpcRegistry.ts')
  const changed = jest.fn<(update: unknown, applicationId?: string) => Promise<void>>().mockResolvedValue(undefined)
  RpcRegistry.set(
    900_020,
    createMockRpc({
      commandMap: {
        'StatusBar.handleEditorStatusChanged': changed,
        'StatusBar.supportsApplicationEditorStatus': () => true,
        'StatusBar.supportsEditorStatusDeltas': () => true,
      },
    }),
  )
  EditorListeners.registerListener(2, 900_020)
  using _rendererWorkerRpc = RendererWorker.registerMockRpc({
    'Application.execute': async () => {},
  })
  const first = { applicationId: 'app-a', id: 900_021, uid: 900_021, uri: 'memfs:///a.txt', widgets: [] }
  const second = { applicationId: 'app-b', id: 900_022, uid: 900_022, uri: 'memfs:///b.txt', widgets: [] }
  const third = { applicationId: 'app-b', id: 900_023, uid: 900_023, uri: 'memfs:///c.txt', widgets: [] }
  for (const editor of [first, second, third]) {
    EditorStates.set(editor.uid, editor as any, editor as any)
  }
  try {
    await DisposeEditor.disposeEditor(second.uid)
    expect(changed).not.toHaveBeenCalled()
    await DisposeEditor.disposeEditor(first.uid)
    expect(changed.mock.calls).toStrictEqual([[undefined, 'app-a']])
  } finally {
    EditorStates.dispose(third.uid)
    EditorListeners.clearAll()
  }
})
