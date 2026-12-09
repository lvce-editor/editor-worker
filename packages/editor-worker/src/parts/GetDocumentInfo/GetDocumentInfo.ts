import * as Assert from '../Assert/Assert.ts'
import * as Character from '../Character/Character.ts'
import * as GetEditor from '../GetEditor/GetEditor.ts'

export interface DocumentInfo {
  readonly languageId: string
  readonly text: string
  readonly uri: string
}

export const getDocumentInfo = (editorUid: number): DocumentInfo => {
  Assert.number(editorUid)
  const editor = GetEditor.getEditor(editorUid)
  return {
    languageId: editor.languageId,
    text: editor.lines.join(Character.NewLine),
    uri: editor.uri,
  }
}
