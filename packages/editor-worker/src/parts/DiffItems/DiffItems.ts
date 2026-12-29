import type { EditorState } from '../State/State.ts'

export const isEqual = (oldState: EditorState, newState: EditorState): boolean => {
  return (
    oldState.textDecorationDom === newState.textDecorationDom &&
    oldState.breadcrumbFileIcon === newState.breadcrumbFileIcon &&
    oldState.breadcrumbsEnabled === newState.breadcrumbsEnabled &&
    oldState.breakPoints === newState.breakPoints &&
    oldState.bracketMatchInfos === newState.bracketMatchInfos &&
    oldState.documentHighlightInfos === newState.documentHighlightInfos &&
    oldState.cursorInfos === newState.cursorInfos &&
    oldState.diagnostics === newState.diagnostics &&
    oldState.documentSymbols === newState.documentSymbols &&
    oldState.endOfLineDecorations === newState.endOfLineDecorations &&
    oldState.focused === newState.focused &&
    oldState.gutterDecorations === newState.gutterDecorations &&
    oldState.highlightActiveLineNumber === newState.highlightActiveLineNumber &&
    oldState.highlightedLine === newState.highlightedLine &&
    oldState.problemsHighlightedRow === newState.problemsHighlightedRow &&
    oldState.lightBulbRowIndex === newState.lightBulbRowIndex &&
    oldState.lineNumbers === newState.lineNumbers &&
    oldState.loadError === newState.loadError &&
    oldState.textInfos === newState.textInfos &&
    oldState.visibleViewLineIndices === newState.visibleViewLineIndices &&
    oldState.differences === newState.differences &&
    oldState.initial === newState.initial &&
    oldState.scrollBarHeight === newState.scrollBarHeight &&
    oldState.deltaX === newState.deltaX &&
    oldState.width === newState.width &&
    oldState.gutterWidth === newState.gutterWidth &&
    oldState.longestLineWidth === newState.longestLineWidth &&
    oldState.minimumSliderSize === newState.minimumSliderSize &&
    oldState.selectionInfos === newState.selectionInfos &&
    oldState.selections === newState.selections &&
    oldState.workspaceUri === newState.workspaceUri
  )
}
