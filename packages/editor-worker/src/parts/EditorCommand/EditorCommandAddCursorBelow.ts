import * as VisualPosition from '../VisualPosition/VisualPosition.ts'

const getWrappedSelections = (editor: any): Uint32Array => {
  const { selections } = editor
  const endRowIndex = selections.at(-2)
  const endColumnIndex = selections.at(-1)
  const { columnIndex, rowIndex } = VisualPosition.moveByVisualRows(editor, endRowIndex, endColumnIndex, 1)
  const isLastVisualRow = rowIndex === endRowIndex && columnIndex === endColumnIndex
  return isLastVisualRow ? selections : new Uint32Array([...selections, rowIndex, columnIndex, rowIndex, columnIndex])
}

// @ts-ignore
const getNewSelections = (selections, linesLength) => {
  const newSelections: number[] = []
  for (let i = 0; i < selections.length; i += 4) {
    const startRowIndex = selections[i]
    const startColumnIndex = selections[i + 1]
    const endRowIndex = selections[i + 2]
    const endColumnIndex = selections[i + 3]
    newSelections.push(startRowIndex, startColumnIndex, endRowIndex, endColumnIndex)
    if (i === selections.length - 4 && endRowIndex < linesLength) {
      newSelections.push(endRowIndex + 1, endColumnIndex, endRowIndex + 1, endColumnIndex)
    }
  }
  return new Uint32Array(newSelections)
}

// @ts-ignore
export const addCursorBelow = (editor) => {
  const { lines, selections } = editor
  const newSelections = VisualPosition.isWrapped(editor) ? getWrappedSelections(editor) : getNewSelections(selections, lines.length)
  return {
    ...editor,
    selections: newSelections,
  }
}
