import type { EditorState } from '../State/State.ts'
import * as TextDocument from '../TextDocument/TextDocument.ts'

export const getDocument = (editor: EditorState) => ({
  documentId: editor.id,
  languageId: editor.languageId,
  text: TextDocument.getText(editor),
  uri: editor.uri,
})

export const sameDocument = (left: EditorState, right: EditorState): boolean =>
  left.uri === right.uri && left.languageId === right.languageId && left.lines === right.lines && left.lifecycle === right.lifecycle

// Text edits keep the same document, so they do not change any of these fields.
export const sameDocumentIdentity = (left: EditorState, right: EditorState): boolean =>
  left.uri === right.uri && left.languageId === right.languageId && left.lifecycle === right.lifecycle
