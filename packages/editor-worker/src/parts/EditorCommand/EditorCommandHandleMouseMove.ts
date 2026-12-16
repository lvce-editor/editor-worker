import { WhenExpression, WidgetId } from '@lvce-editor/constants'
import { RendererWorker } from '@lvce-editor/rpc-registry'
import * as DefinitionLinkDecoration from '../DefinitionLinkDecoration/DefinitionLinkDecoration.ts'
import * as EditorHoverState from '../EditorHoverState/EditorHoverState.ts'
import * as Editors from '../EditorStates/EditorStates.ts'
import * as Id from '../Id/Id.ts'
import * as RemoveEditorWidget from '../RemoveEditorWidget/RemoveEditorWidget.ts'
import * as WidgetRevision from '../WidgetRevision/WidgetRevision.ts'
import * as EditorCommandHandleMouseMoveWithAltKey from './EditorCommandHandleMouseMoveWithAltKey.ts'
import * as EditorPosition from './EditorCommandPosition.ts'
import * as EditorCommandShowHover from './EditorCommandShowHover.ts'

const showHover = async (editor: any, position: any, token: number) => {
  const instance = Editors.get(editor.uid)
  if (!instance) {
    return
  }
  const latestEditor = instance.newState
  if (!latestEditor.hoverEnabled) {
    return
  }
  const newEditor = await EditorCommandShowHover.showHover(latestEditor, position)
  const latestInstance = Editors.get(editor.uid)
  if (latestEditor === newEditor || !latestInstance || latestInstance.newState !== latestEditor || EditorHoverState.get().token !== token) {
    return
  }
  Editors.set(editor.uid, latestInstance.oldState, newEditor)
  await RendererWorker.invoke('Editor.renderPending', editor.uid)
}

// Code lenses occupy their own view row above the document row they belong to.
// Hovering them must not show (or keep showing) the hover of that document row.
const hideHover = async (editor: any, token: number) => {
  const instance = Editors.get(editor.uid)
  if (!instance || EditorHoverState.get().token !== token) {
    return
  }
  const latestEditor = instance.newState
  if (!latestEditor.widgets?.some((widget: any) => widget.id === WidgetId.Hover)) {
    return
  }
  const newEditor = {
    ...latestEditor,
    additionalFocus: 0,
    focus: WhenExpression.FocusEditorText,
    focused: true,
    widgetRevision: WidgetRevision.next(editor.uid),
    widgets: RemoveEditorWidget.removeEditorWidget(latestEditor.widgets, WidgetId.Hover),
  }
  Editors.set(editor.uid, instance.oldState, newEditor)
  await RendererWorker.invoke('Editor.renderPending', editor.uid)
}

// TODO several things can happen:
// 1. highlight link when alt key is pressed
// 2. show hover info
// 3. selection moves
// 4. highlight go to definition
// 5. show color picker
// 6. show error info

const onHoverIdle = async (token: number) => {
  try {
    const { editor, token: latestToken, x, y } = EditorHoverState.get()
    if (latestToken !== token || !editor) {
      return
    }
    const instance = Editors.get(editor.uid)
    if (!instance || !instance.newState.hoverEnabled) {
      return
    }
    if (EditorPosition.isCodeLensAt(editor, y)) {
      await hideHover(editor, token)
      return
    }
    const position = await EditorPosition.at(editor, x, y)
    await showHover(editor, position, token)
  } catch {
    // Hover providers are optional and should not surface errors from an idle mouse event.
  }
}

export const handleMouseMove = async (editor: any, x: number, y: number, altKey: boolean) => {
  EditorHoverState.clear()
  if (altKey) {
    return EditorCommandHandleMouseMoveWithAltKey.handleMouseMoveWithAltKey(editor, x, y)
  }
  const editorWithoutDefinitionLink = DefinitionLinkDecoration.clear(editor)
  if (!editorWithoutDefinitionLink.hoverEnabled) {
    return editorWithoutDefinitionLink
  }
  const token = Id.create()
  const timeout = setTimeout(onHoverIdle, editorWithoutDefinitionLink.hoverDelay ?? 200, token)
  EditorHoverState.set(editorWithoutDefinitionLink, timeout, x, y, token)
  return editorWithoutDefinitionLink
}
