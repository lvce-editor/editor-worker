// @ts-ignore
import * as Editor from '../Editor/Editor.ts'
import * as VisualPosition from '../VisualPosition/VisualPosition.ts'

// @ts-ignore
const getSelectUpChanges = (selections) => {
  const newSelections = new Uint32Array(selections.length)
  for (let i = 0; i < selections.length; i += 4) {
    newSelections[i] = selections[i]
    newSelections[i + 1] = selections[i + 1]
    newSelections[i + 2] = Math.max(selections[i + 2] - 1, 0)
    newSelections[i + 3] = selections[i + 3]
  }
  return newSelections
}

const getWrappedSelections = (editor: any): Uint32Array => {
  const newSelections = new Uint32Array(editor.selections)
  for (let i = 0; i < newSelections.length; i += 4) {
    const { columnIndex, rowIndex } = VisualPosition.moveByVisualRows(editor, newSelections[i + 2], newSelections[i + 3], -1)
    newSelections[i + 2] = rowIndex
    newSelections[i + 3] = columnIndex
  }
  return newSelections
}

// @ts-ignore
export const selectUp = (editor) => {
  const { selections } = editor
  const newSelections = VisualPosition.isWrapped(editor) ? getWrappedSelections(editor) : getSelectUpChanges(selections)
  return Editor.scheduleSelections(editor, newSelections)
}
