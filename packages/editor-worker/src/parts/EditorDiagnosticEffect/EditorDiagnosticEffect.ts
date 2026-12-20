import type { EditorState } from '../State/State.ts'
import * as UpdateDiagnostics from '../UpdateDiagnostics/UpdateDiagnostics.ts'

export const editorDiagnosticEffect = {
  apply(editor: any) {
    return UpdateDiagnostics.updateDiagnostics(editor)
  },
  isActive: (oldEditor: EditorState, newEditor: EditorState) =>
    !oldEditor.initial &&
    !newEditor.loadError &&
    newEditor.diagnosticsEnabled &&
    (oldEditor.lines !== newEditor.lines || oldEditor.languageId !== newEditor.languageId),
  /**
  Requests diagnostics after a state change. Text edits are debounced, other
  changes such as a new language mode are requested immediately.
  */
  schedule(oldEditor: EditorState, newEditor: any): void {
    if (oldEditor.lines === newEditor.lines || newEditor.id === undefined) {
      if (newEditor.id !== undefined) {
        UpdateDiagnostics.cancelScheduledDiagnostics(newEditor.id)
      }
      void UpdateDiagnostics.updateDiagnostics(newEditor)
      return
    }
    UpdateDiagnostics.scheduleDiagnostics(newEditor)
  },
}
