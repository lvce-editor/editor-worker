import { beforeEach, expect, jest, test } from '@jest/globals'
import { WidgetId } from '@lvce-editor/constants'

const invoke = jest.fn<(...args: any[]) => Promise<any>>()

jest.unstable_mockModule('../src/parts/GetWidgetInvoke/GetWidgetInvoke.ts', () => ({
  getWidgetInvoke: jest.fn(() => invoke),
}))

const Editors = await import('../src/parts/EditorStates/EditorStates.ts')
const { executeWidgetCommand } = await import('../src/parts/ExecuteWidgetCommand/ExecuteWidgetCommand.ts')

const editorUid = 911
const widgetUid = 912

beforeEach(() => {
  invoke.mockReset()
})

test('keeps the unrendered result of a pointer move when the pointer is released', async () => {
  const editor: any = {
    uid: editorUid,
    widgets: [{ id: WidgetId.Find, newState: { commands: [], uid: widgetUid } }],
  }
  Editors.set(editorUid, editor, editor)
  const css = ['Viewlet.setCss', widgetUid, 'moved']
  const renderResults = [[css], []]
  invoke.mockImplementation(async (method: string) => {
    return method === 'FindWidget.render2' ? renderResults.shift() : []
  })

  const moved = await executeWidgetCommand(editor, 'FindWidget', 'FindWidget.handleResizerPointerMove', 0, WidgetId.Find, 0, 0)
  Editors.set(editorUid, editor, moved)
  const released = await executeWidgetCommand(moved, 'FindWidget', 'FindWidget.handleResizerPointerUp', 0, WidgetId.Find, 0, 0)

  expect(released.widgets[0].newState.commands).toStrictEqual([css])
})
