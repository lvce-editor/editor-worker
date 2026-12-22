import * as VisualPosition from '../VisualPosition/VisualPosition.ts'

const getWrappedSelections = (editor: any): Uint32Array => {
  const { selections } = editor
  const { columnIndex, rowIndex } = VisualPosition.moveByVisualRows(editor, selections[0], selections[1], -1)
  const isFirstVisualRow =
    rowIndex === selections[0] &&
    VisualPosition.getVisualRowAt(editor, rowIndex, selections[1]) === VisualPosition.getVisualRowAt(editor, rowIndex, columnIndex)
  return isFirstVisualRow ? selections : new Uint32Array([rowIndex, columnIndex, rowIndex, columnIndex, ...selections])
}

// @ts-ignore
const getNewSelections = (selections) => {
  const newSelections: number[] = []
  for (let i = 0; i < selections.length; i += 4) {
    const startRowIndex = selections[i]
    const startColumnIndex = selections[i + 1]
    const endRowIndex = selections[i + 2]
    const endColumnIndex = selections[i + 3]
    if (i === 0 && startRowIndex !== 0) {
      newSelections.push(startRowIndex - 1, startColumnIndex, startRowIndex - 1, startColumnIndex)
    }
    newSelections.push(startRowIndex, startColumnIndex, endRowIndex, endColumnIndex)
  }
  return new Uint32Array(newSelections)
}

// @ts-ignore
export const addCursorAbove = (editor) => {
  const { selections } = editor
  const newSelections = VisualPosition.isWrapped(editor) ? getWrappedSelections(editor) : getNewSelections(selections)
  return {
    ...editor,
    selections: newSelections,
  }
}
