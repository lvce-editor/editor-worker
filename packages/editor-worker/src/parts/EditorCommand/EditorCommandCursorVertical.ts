import * as Editor from '../Editor/Editor.ts'
import * as EditorSelection from '../EditorSelection/EditorSelection.ts'
import * as VisualPosition from '../VisualPosition/VisualPosition.ts'

const moveSelectionWithoutIntlSegmenter = (
  selections: any,
  i: number,
  selectionStartRow: number,
  selectionStartColumn: number,
  selectionEndRow: number,
  selectionEndColumn: number,
) => {
  if (selectionStartRow === 0) {
    EditorSelection.moveRangeToPosition(selections, i, 0, 0)
  } else {
    EditorSelection.moveRangeToPosition(selections, i, selectionStartRow - 1, selectionStartColumn)
  }
}

const getNewSelections = (selections: any) => {
  return EditorSelection.map(selections, moveSelectionWithoutIntlSegmenter)
}

export const cursorVertical = (editor: any, getPosition: any, getEdgePosition: any, delta: any) => {
  const { selections } = editor
  const newSelections = VisualPosition.isWrapped(editor)
    ? EditorSelection.map(selections, (result: Uint32Array, index: number, startRow: number, startColumn: number) => {
        const { columnIndex, rowIndex } = VisualPosition.moveByVisualRows(editor, startRow, startColumn, delta)
        EditorSelection.moveRangeToPosition(result, index, rowIndex, columnIndex)
      })
    : getNewSelections(selections)
  return Editor.scheduleSelections(editor, newSelections)
}
