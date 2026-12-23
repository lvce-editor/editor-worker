// @ts-ignore
import * as Editor from '../Editor/Editor.ts'
import * as VisualPosition from '../VisualPosition/VisualPosition.ts'

// @ts-ignore
const getSelectDownChanges = (lines, selections) => {
  const max = lines.length - 1
  const newSelections = new Uint32Array(selections.length)
  for (let i = 0; i < selections.length; i += 4) {
    newSelections[i] = selections[i]
    newSelections[i + 1] = selections[i + 1]
    newSelections[i + 2] = Math.min(selections[i + 2] + 1, max)
    newSelections[i + 3] = selections[i + 3]
  }
  return newSelections
}

const getWrappedSelections = (editor: any): Uint32Array => {
  const newSelections = new Uint32Array(editor.selections)
  for (let i = 0; i < newSelections.length; i += 4) {
    const { columnIndex, rowIndex } = VisualPosition.moveByVisualRows(editor, newSelections[i + 2], newSelections[i + 3], 1)
    newSelections[i + 2] = rowIndex
    newSelections[i + 3] = columnIndex
  }
  return newSelections
}

// @ts-ignore
export const selectDown = (editor) => {
  const { lines, selections } = editor
  const newSelections = VisualPosition.isWrapped(editor) ? getWrappedSelections(editor) : getSelectDownChanges(lines, selections)
  return Editor.scheduleSelections(editor, newSelections)
}
