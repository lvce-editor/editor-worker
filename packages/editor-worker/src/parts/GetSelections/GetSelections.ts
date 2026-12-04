import * as GetEditor from '../GetEditor/GetEditor.ts'

export const getSelections = (editorUid: number) => {
  const { selections } = GetEditor.getEditor(editorUid)
  return selections
}
