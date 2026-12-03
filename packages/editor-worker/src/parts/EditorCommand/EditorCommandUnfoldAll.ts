import * as EditorFolding from '../EditorFolding/EditorFolding.ts'

export const unfoldAll = (editor: any) => {
  const { foldingRanges = [] } = editor
  if (foldingRanges.length === 0) {
    return editor
  }
  return EditorFolding.updateLayout(editor, [])
}
