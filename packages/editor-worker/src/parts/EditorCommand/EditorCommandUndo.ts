import type { EditorState } from '../State/State.ts'
import * as Editor from '../Editor/Editor.ts'
import * as InverseChanges from '../InverseChanges/InverseChanges.ts'

export const undo = (state: EditorState): EditorState | Promise<EditorState> => {
  const { undoStack } = state
  if (undoStack.length === 0) {
    return state
  }
  const last = undoStack.at(-1)
  const inverseChanges = InverseChanges.inverseChanges(last)
  const selectionChanges = last.selectionHistory?.before
  let { invalidStartIndex } = state
  for (const change of last) {
    invalidStartIndex = Math.min(invalidStartIndex, change.start.rowIndex)
  }
  const newState = {
    ...state,
    invalidStartIndex,
    redoStack: [...(state.redoStack || []), last],
    undoStack: undoStack.slice(0, -1),
  }
  return Editor.scheduleDocumentAndCursorsSelectionIsUndo(newState, inverseChanges, selectionChanges)
}
