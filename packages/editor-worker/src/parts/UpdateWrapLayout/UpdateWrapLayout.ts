import type { EditorState } from '../State/State.ts'
import * as EditorFolding from '../EditorFolding/EditorFolding.ts'
import * as VisualPosition from '../VisualPosition/VisualPosition.ts'
import * as WordWrap from '../WordWrap/WordWrap.ts'

// Applies measured wrap positions, which replace the estimates of the last layout.
export const updateWrapLayout = (editor: EditorState): EditorState => {
  const { foldingRanges = [], wrapBreaks } = editor
  return WordWrap.getWrapBreaks(editor) === wrapBreaks ? editor : EditorFolding.updateLayout(editor, foldingRanges)
}

// Keeps the text at the top of the editor in place when lines wrap differently.
export const preserveScrollPosition = (oldEditor: EditorState, newEditor: EditorState): EditorState => {
  const {
    deltaY: oldDeltaY,
    foldingRanges: oldFoldingRanges,
    initial,
    itemHeight: oldItemHeight,
    lines: oldLines,
    wrapBreaks: oldWrapBreaks,
  } = oldEditor
  const { deltaY, foldingRanges, itemHeight, lines, wrapBreaks } = newEditor
  if (initial || oldLines !== lines || oldWrapBreaks === wrapBreaks || oldFoldingRanges !== foldingRanges || !oldDeltaY || !oldItemHeight) {
    return newEditor
  }
  const oldVisualRow = Math.floor(oldDeltaY / oldItemHeight)
  const { rowIndex, start } = VisualPosition.getRowPartAtVisualRow(oldEditor, oldVisualRow)
  const visualRow = VisualPosition.getVisualRowAt(newEditor, rowIndex, start)
  const newDeltaY = visualRow * itemHeight + ((oldDeltaY % oldItemHeight) / oldItemHeight) * itemHeight
  return newDeltaY === deltaY ? newEditor : EditorFolding.updateLayout({ ...newEditor, deltaY: newDeltaY }, foldingRanges)
}
