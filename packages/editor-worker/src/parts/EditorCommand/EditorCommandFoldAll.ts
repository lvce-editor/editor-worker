import * as EditorFolding from '../EditorFolding/EditorFolding.ts'
import * as EditorFoldRanges from '../EditorFoldRanges/EditorFoldRanges.ts'

export const foldAll = async (editor: any) => {
  const { foldingRanges = [] } = editor
  const ranges = await EditorFoldRanges.getAvailableRanges(editor)
  if (ranges.length === 0) {
    return editor
  }
  const newRanges = EditorFolding.getOutermostRanges([...foldingRanges, ...ranges])
  return EditorFoldRanges.applyFoldingRanges(editor, newRanges)
}
