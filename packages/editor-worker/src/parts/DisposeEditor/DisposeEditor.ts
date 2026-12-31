import { WidgetId } from '@lvce-editor/constants'
import * as ApplicationRpc from '../ApplicationRpc/ApplicationRpc.ts'
import * as AutoSave from '../AutoSave/AutoSave.ts'
import * as ColorPickerWorker from '../ColorPickerWorker/ColorPickerWorker.ts'
import * as EditorCodeLens from '../EditorCodeLens/EditorCodeLens.ts'
import * as EditorDocumentHighlights from '../EditorDocumentHighlights/EditorDocumentHighlights.ts'
import * as EditorDocumentLinks from '../EditorDocumentLinks/EditorDocumentLinks.ts'
import * as EditorHoverDismissalState from '../EditorHoverDismissalState/EditorHoverDismissalState.ts'
import * as EditorHoverState from '../EditorHoverState/EditorHoverState.ts'
import * as EditorLightBulb from '../EditorLightBulb/EditorLightBulb.ts'
import * as EditorMessageDismissalState from '../EditorMessageDismissalState/EditorMessageDismissalState.ts'
import * as EditorStates from '../EditorStates/EditorStates.ts'
import * as LinkedEditingRequest from '../LinkedEditing/LinkedEditingRequest.ts'
import { notifyEditorStatusCleared } from '../NotifyEditorStatusChange/NotifyEditorStatusChange.ts'
import * as RenameWorker from '../RenameWorker/RenameWorker.ts'
import * as RenderedDoms from '../RenderedDoms/RenderedDoms.ts'
import * as RenderWidgets from '../RenderWidgets/RenderWidgets.ts'
import * as SyntaxHighlightingState from '../SyntaxHighlightingState/SyntaxHighlightingState.ts'
import * as SyntaxHighlightingWorker from '../SyntaxHighlightingWorker/SyntaxHighlightingWorker.ts'
import * as UpdateDiagnostics from '../UpdateDiagnostics/UpdateDiagnostics.ts'
import * as WidgetRevision from '../WidgetRevision/WidgetRevision.ts'

export const disposeEditor = async (editorUid: number): Promise<readonly any[]> => {
  const editor = EditorStates.get(editorUid)?.newState
  if (!editor) {
    return []
  }
  if (editor.lifecycle) {
    editor.lifecycle.disposed = true
    delete editor.lifecycle.sentLines
  }
  // Invalidate the registry before awaiting widget or worker cleanup.
  UpdateDiagnostics.clearDiagnosticRequestState(editorUid)
  EditorStates.dispose(editorUid)
  try {
    await ApplicationRpc.invoke(editor.applicationId, 'Layout.handleDiagnosticsChange', editor.uri)
  } catch {
    // Older renderer workers do not support diagnostics change listeners.
  }
  RenderedDoms.dispose(editorUid)
  AutoSave.dispose(editorUid)
  LinkedEditingRequest.dispose(editorUid)
  EditorDocumentLinks.clear(editorUid)
  EditorDocumentHighlights.cancel(editorUid)
  EditorCodeLens.cancelPendingRequest(editorUid)
  EditorLightBulb.dispose(editorUid)
  EditorHoverState.clear(editorUid)
  EditorHoverDismissalState.clear(editorUid)
  EditorMessageDismissalState.clear(editorUid)
  WidgetRevision.dispose(editorUid)
  const pending: Promise<unknown>[] = []
  if (SyntaxHighlightingState.getEnabled()) {
    pending.push(SyntaxHighlightingWorker.invoke('TextDocument.dispose', editor.id))
  }
  for (const widget of editor.widgets) {
    if (widget.id === WidgetId.ColorPicker) {
      pending.push(ColorPickerWorker.invoke('ColorPicker.dispose', widget.newState.uid))
    }
  }
  const commands = RenderWidgets.renderWidgets(editor, {
    ...editor,
    widgets: [],
  })
  pending.push(RenameWorker.dispose())
  await Promise.all(pending)
  const { applicationId } = editor
  const hasApplicationEditor = EditorStates.getKeys().some((uid) => EditorStates.get(Number(uid))?.newState.applicationId === applicationId)
  if (!hasApplicationEditor) {
    await notifyEditorStatusCleared(applicationId)
  }
  return commands
}
