import * as EditorFolding from '../EditorFolding/EditorFolding.ts'
import * as EditorFoldRanges from '../EditorFoldRanges/EditorFoldRanges.ts'

export const fold = async (editor: any) => {
  const { foldingRanges = [], primarySelectionIndex = 0, selections } = editor
  const rowIndex = selections[primarySelectionIndex]
  const ranges = await EditorFoldRanges.getAvailableRanges(editor)
  const range = EditorFolding.findInnermostRange(ranges, rowIndex)
  if (!range) {
    return editor
  }
  const newRanges = EditorFolding.addRange(foldingRanges, range)
  if (newRanges === foldingRanges) {
    return editor
  }
  return EditorFoldRanges.applyFoldingRanges(editor, newRanges)
}
