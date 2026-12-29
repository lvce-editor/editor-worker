import type { Diagnostic } from '../Diagnostic/Diagnostic.ts'
import type { EditorState } from '../State/State.ts'
import * as ApplicationExtensionRpc from '../ApplicationExtensionRpc/ApplicationExtensionRpc.ts'
import { diagnosticContainsPosition } from '../DiagnosticContainsPosition/DiagnosticContainsPosition.ts'
import * as GetOffsetAtCursor from '../GetOffsetAtCursor/GetOffsetAtCursor.ts'
import * as TextDocument from '../TextDocument/TextDocument.ts'

const hasDiagnosticAtPosition = (diagnostics: readonly Diagnostic[], rowIndex: number, columnIndex: number): boolean =>
  diagnostics.some((diagnostic) => diagnosticContainsPosition(diagnostic, rowIndex, columnIndex))

export const hasDiagnosticAtCursor = (editor: EditorState): boolean => {
  const { diagnostics = [], selections } = editor
  if (!selections || selections.length !== 4 || selections[0] !== selections[2] || selections[1] !== selections[3]) {
    return false
  }
  return hasDiagnosticAtPosition(diagnostics, selections[0], selections[1])
}

export const shouldUpdateLightBulb = (oldState: EditorState, newState: EditorState): boolean =>
  oldState.diagnostics !== newState.diagnostics ||
  oldState.languageId !== newState.languageId ||
  oldState.selections !== newState.selections ||
  oldState.uri !== newState.uri

/**
Keeps the light bulb while the cursor stays on a diagnostic in the same row, until providers answered for the new position.
*/
export const getRetainedLightBulbRowIndex = (editor: EditorState): number => {
  const { lightBulbRowIndex = -1, selections } = editor
  return hasDiagnosticAtCursor(editor) && selections[0] === lightBulbRowIndex ? lightBulbRowIndex : -1
}

export const getLightBulbRowIndex = async (editor: EditorState): Promise<number> => {
  if (!hasDiagnosticAtCursor(editor)) {
    return -1
  }
  const { languageId, selections, uri } = editor
  const rowIndex = selections[0]
  const textDocument = {
    documentId: editor.uid,
    languageId,
    text: TextDocument.getText(editor),
    uri,
  }
  const offset = GetOffsetAtCursor.getOffsetAtCursor(editor)
  try {
    const actions = await ApplicationExtensionRpc.invoke(editor.applicationId, 'Extensions.executeCodeActionProviders', textDocument, offset)
    return Array.isArray(actions) && actions.length > 0 ? rowIndex : -1
  } catch {
    return -1
  }
}
