import * as Editor from '../Editor/Editor.ts'
import * as VisualPosition from '../VisualPosition/VisualPosition.ts'
import * as EditorDelta from './EditorCommandDelta.ts'
import * as EditorSelectHorizontalRight from './EditorCommandSelectHorizontalRight.ts'

// @ts-ignore
export const editorSelectAllRight = (editor) => {
  if (VisualPosition.isWrapped(editor)) {
    const newSelections = new Uint32Array(editor.selections)
    for (let i = 0; i < newSelections.length; i += 4) {
      newSelections[i + 3] = VisualPosition.getEndColumn(editor, newSelections[i + 2], newSelections[i + 3])
    }
    return Editor.scheduleSelections(editor, newSelections)
  }
  return EditorSelectHorizontalRight.editorSelectHorizontalRight(editor, EditorDelta.lineEnd)
}
