import * as EditorPosition from '../EditorCommand/EditorCommandPosition.ts'

export const getPositionAtCursor = (editor: any) => {
  const { selections } = editor
  const rowIndex = selections[0]
  const columnIndex = selections[1]
  const x = EditorPosition.x(editor, rowIndex, columnIndex) + (editor.gutterWidth || 0)
  const y = EditorPosition.y(editor, rowIndex, columnIndex)
  return {
    columnIndex,
    editorWidth: editor.width,
    editorX: editor.x,
    rowIndex,
    x,
    y,
  }
}
