import * as Editor from '../Editor/Editor.ts'
import * as EditorSelection from '../EditorSelection/EditorSelection.ts'
import * as VisualPosition from '../VisualPosition/VisualPosition.ts'
import * as EditorCursorHorizontalLeft from './EditorCommandCursorHorizontalLeft.ts'
import * as EditorDelta from './EditorCommandDelta.ts'
import * as EditorGetPositionLeft from './EditorCommandGetPositionLeft.ts'

const moveToStart = (
  editor: any,
  result: Uint32Array,
  index: number,
  startRow: number,
  startColumn: number,
  endRow: number,
  endColumn: number,
): void => {
  if (!EditorSelection.isEmpty(startRow, startColumn, endRow, endColumn)) {
    EditorSelection.moveRangeToPosition(result, index, editor.selections[index], editor.selections[index + 1])
    return
  }
  // Move to the start of the visual row first, and from there to the start of the line.
  const { start } = VisualPosition.getRowPart(editor, startRow, startColumn)
  if (start > 0 && startColumn > start) {
    EditorSelection.moveRangeToPosition(result, index, startRow, start)
    return
  }
  EditorGetPositionLeft.moveToPositionLeft(result, index, startRow, startColumn, editor.lines, EditorDelta.lineCharacterStart)
  EditorGetPositionLeft.moveToPositionLeft(result, index + 2, startRow, startColumn, editor.lines, EditorDelta.lineCharacterStart)
}

// @ts-ignore
export const cursorHome = (editor) => {
  if (VisualPosition.isWrapped(editor)) {
    return Editor.scheduleSelections(editor, EditorSelection.map(editor.selections, moveToStart.bind(null, editor)))
  }
  return EditorCursorHorizontalLeft.editorCursorHorizontalLeft(editor, EditorDelta.lineCharacterStart)
}
