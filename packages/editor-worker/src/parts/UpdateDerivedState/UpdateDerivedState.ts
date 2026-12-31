import type { EditorState } from '../State/State.ts'
import { areTextDecorationsEqual } from '../AreTextDecorationsEqual/AreTextDecorationsEqual.ts'
import { emptyDocumentHighlights } from '../DocumentHighlight/DocumentHighlight.ts'
import { sameDocumentIdentity } from '../EditorCodeLens/CodeLensDocument.ts'
import { shiftCodeLensRows } from '../EditorCodeLens/ShiftCodeLensRows.ts'
import * as EditorFolding from '../EditorFolding/EditorFolding.ts'
import * as EditorSelection from '../EditorSelection/EditorSelection.ts'
import * as EditorText from '../EditorText/EditorText.ts'
import { emptyIncrementalEdits } from '../EmptyIncrementalEdits/EmptyIncrementalEdits.ts'
import { getDocumentSymbols } from '../GetDocumentSymbols/GetDocumentSymbols.ts'
import { getEditorGutterDecorations } from '../GetEditorGutterDecorations/GetEditorGutterDecorations.ts'
import { getEditorTextDecorations } from '../GetEditorTextDecorations/GetEditorTextDecorations.ts'
import * as GetLightBulbRowIndex from '../GetLightBulbRowIndex/GetLightBulbRowIndex.ts'
import * as GetMinimapLines from '../GetMinimapLines/GetMinimapLines.ts'
import { getTextDecorationsVirtualDom } from '../GetTextDecorationsVirtualDom/GetTextDecorationsVirtualDom.ts'
import * as GetVisibleBracketMatches from '../GetVisibleBracketMatches/GetVisibleBracketMatches.ts'
import * as GetVisibleDiagnostics from '../GetVisibleDiagnostics/GetVisibleDiagnostics.ts'
import * as GetVisibleDocumentHighlights from '../GetVisibleDocumentHighlights/GetVisibleDocumentHighlights.ts'
import { getLinkedEditingVirtualDom } from '../LinkedEditing/GetLinkedEditingVirtualDom.ts'
import * as SyncIncremental from '../SyncIncremental/SyncIncremental.ts'
import { updateHorizontalLayout } from '../UpdateHorizontalLayout/UpdateHorizontalLayout.ts'
import { preserveScrollPosition, updateWrapLayout } from '../UpdateWrapLayout/UpdateWrapLayout.ts'

const shouldUpdateDiagnosticData = (oldState: EditorState, newState: EditorState): boolean => {
  return (
    oldState.diagnostics !== newState.diagnostics ||
    ((newState.diagnostics?.length ?? 0) > 0 &&
      (oldState.deltaX !== newState.deltaX ||
        oldState.minLineY !== newState.minLineY ||
        oldState.charWidth !== newState.charWidth ||
        oldState.fontFamily !== newState.fontFamily ||
        oldState.fontSize !== newState.fontSize ||
        oldState.fontWeight !== newState.fontWeight ||
        oldState.isMonospaceFont !== newState.isMonospaceFont ||
        oldState.letterSpacing !== newState.letterSpacing ||
        oldState.lines !== newState.lines ||
        oldState.rowHeight !== newState.rowHeight ||
        oldState.rtl !== newState.rtl ||
        oldState.tabSize !== newState.tabSize ||
        oldState.width !== newState.width ||
        (Boolean(oldState.wrapBreaks || newState.wrapBreaks) && oldState.visibleViewLineIndices !== newState.visibleViewLineIndices)))
  )
}

const shouldUpdateSelectionData = (oldState: EditorState, newState: EditorState): boolean => {
  return (
    oldState.selections !== newState.selections ||
    oldState.focused !== newState.focused ||
    oldState.deltaX !== newState.deltaX ||
    oldState.minLineY !== newState.minLineY ||
    oldState.maxLineY !== newState.maxLineY ||
    oldState.visibleViewLineIndices !== newState.visibleViewLineIndices ||
    oldState.foldingRanges !== newState.foldingRanges ||
    oldState.differences !== newState.differences ||
    oldState.charWidth !== newState.charWidth ||
    oldState.cursorWidth !== newState.cursorWidth ||
    oldState.fontFamily !== newState.fontFamily ||
    oldState.fontSize !== newState.fontSize ||
    oldState.fontWeight !== newState.fontWeight ||
    oldState.isMonospaceFont !== newState.isMonospaceFont ||
    oldState.letterSpacing !== newState.letterSpacing ||
    oldState.lines !== newState.lines ||
    oldState.rowHeight !== newState.rowHeight ||
    oldState.rtl !== newState.rtl ||
    oldState.tabSize !== newState.tabSize ||
    oldState.width !== newState.width
  )
}

const shouldUpdateBracketMatchData = (oldState: EditorState, newState: EditorState): boolean => {
  if (!('bracketMatchInfos' in newState)) {
    return false
  }
  return oldState.selections !== newState.selections || isVisibleTextLayoutChanged(oldState, newState)
}

const isVisibleTextLayoutChanged = (oldState: EditorState, newState: EditorState): boolean => {
  return (
    oldState.lines !== newState.lines ||
    oldState.minLineY !== newState.minLineY ||
    oldState.maxLineY !== newState.maxLineY ||
    oldState.visibleLineIndices !== newState.visibleLineIndices ||
    oldState.visibleViewLineIndices !== newState.visibleViewLineIndices ||
    oldState.foldingRanges !== newState.foldingRanges ||
    oldState.differences !== newState.differences ||
    oldState.charWidth !== newState.charWidth ||
    oldState.fontFamily !== newState.fontFamily ||
    oldState.fontSize !== newState.fontSize ||
    oldState.fontWeight !== newState.fontWeight ||
    oldState.isMonospaceFont !== newState.isMonospaceFont ||
    oldState.letterSpacing !== newState.letterSpacing ||
    oldState.rowHeight !== newState.rowHeight ||
    oldState.rtl !== newState.rtl ||
    oldState.tabSize !== newState.tabSize ||
    oldState.width !== newState.width
  )
}

const shouldUpdateVisibleTextData = (oldState: EditorState, newState: EditorState): boolean => {
  if (oldState.deltaX === newState.deltaX && (oldState.textInfos !== newState.textInfos || oldState.differences !== newState.differences)) {
    return false
  }

  return (
    oldState.lines !== newState.lines ||
    oldState.tokenizerId !== newState.tokenizerId ||
    oldState.languageId !== newState.languageId ||
    oldState.minLineY !== newState.minLineY ||
    oldState.maxLineY !== newState.maxLineY ||
    oldState.visibleLineIndices !== newState.visibleLineIndices ||
    oldState.visibleViewLineIndices !== newState.visibleViewLineIndices ||
    oldState.decorations !== newState.decorations ||
    oldState.embeds !== newState.embeds ||
    oldState.deltaX !== newState.deltaX ||
    oldState.width !== newState.width ||
    oldState.charWidth !== newState.charWidth ||
    oldState.rtl !== newState.rtl ||
    oldState.tabSize !== newState.tabSize ||
    oldState.horizontalVirtualizationThreshold !== newState.horizontalVirtualizationThreshold ||
    oldState.fontFamily !== newState.fontFamily ||
    oldState.fontSize !== newState.fontSize ||
    oldState.fontWeight !== newState.fontWeight ||
    oldState.letterSpacing !== newState.letterSpacing ||
    oldState.isMonospaceFont !== newState.isMonospaceFont ||
    oldState.highlightedLine !== newState.highlightedLine ||
    oldState.foldingRanges !== newState.foldingRanges ||
    oldState.debugEnabled !== newState.debugEnabled
  )
}

const shouldUpdateMinimapData = (oldState: EditorState, newState: EditorState): boolean => {
  return (
    newState.minimapEnabled &&
    (!oldState.minimapEnabled ||
      oldState.lines !== newState.lines ||
      oldState.tokenizerId !== newState.tokenizerId ||
      oldState.languageId !== newState.languageId)
  )
}

const mergeConflictsEqual = (oldState: EditorState, newState: EditorState): boolean => {
  const oldConflicts = oldState.mergeConflicts || []
  const newConflicts = newState.mergeConflicts || []
  if (oldConflicts.length !== newConflicts.length) {
    return false
  }
  return oldConflicts.every((conflict, index) => {
    const other = newConflicts[index]
    return conflict.startRowIndex === other.startRowIndex && conflict.endRowIndex === other.endRowIndex
  })
}

// Callers such as edit commands compute textInfos for the layout they know about.
// When this function changes that layout (for example by clearing stale code lens
// rows), the provided textInfos no longer match the visible document rows.
const haveSameVisibleRows = (left: EditorState, right: EditorState): boolean => {
  if (left.minLineY !== right.minLineY || left.maxLineY !== right.maxLineY || left.wrapBreaks !== right.wrapBreaks) {
    return false
  }
  // Rows of the same line look different when it wraps and is scrolled.
  if (right.wrapBreaks && left.deltaY !== right.deltaY) {
    return false
  }
  const leftRows = left.visibleLineIndices
  const rightRows = right.visibleLineIndices
  if (leftRows === rightRows) {
    return true
  }
  if (!leftRows || !rightRows || leftRows.length !== rightRows.length) {
    return false
  }
  return leftRows.every((rowIndex, index) => rowIndex === rightRows[index])
}

export const updateDerivedState = async (oldState: EditorState, newState: EditorState, deferGutterDecorations = false): Promise<EditorState> => {
  const horizontalState =
    oldState.initial ||
    oldState.lines !== newState.lines ||
    oldState.width !== newState.width ||
    oldState.charWidth !== newState.charWidth ||
    oldState.fontFamily !== newState.fontFamily ||
    oldState.fontSize !== newState.fontSize ||
    oldState.fontWeight !== newState.fontWeight ||
    oldState.isMonospaceFont !== newState.isMonospaceFont ||
    oldState.letterSpacing !== newState.letterSpacing ||
    oldState.rtl !== newState.rtl ||
    oldState.tabSize !== newState.tabSize ||
    oldState.lineNumbers !== newState.lineNumbers ||
    oldState.breakPoints !== newState.breakPoints ||
    oldState.gutterDecorations !== newState.gutterDecorations ||
    oldState.lightBulbRowIndex !== newState.lightBulbRowIndex ||
    oldState.wordWrap !== newState.wordWrap
      ? await updateHorizontalLayout(newState)
      : newState
  const linesChanged = oldState.lines !== newState.lines
  // Text edits keep the rows shown until the providers are queried again after typing has paused.
  const clearCodeLenses = oldState.codeLensRows && (!newState.codeLensEnabled || !sameDocumentIdentity(oldState, newState))
  const codeLensRows = clearCodeLenses
    ? undefined
    : linesChanged && horizontalState.codeLensRows
      ? shiftCodeLensRows(oldState.lines, newState.lines, horizontalState.codeLensRows)
      : horizontalState.codeLensRows
  const codeLensRowsChanged = oldState.codeLensRows !== codeLensRows
  const layoutState =
    (linesChanged || codeLensRowsChanged) && 'foldingRanges' in newState
      ? EditorFolding.updateLayout({ ...horizontalState, codeLensRows }, linesChanged ? [] : horizontalState.foldingRanges)
      : oldState.wrapBreaks || newState.wordWrap
        ? preserveScrollPosition(oldState, updateWrapLayout(horizontalState))
        : horizontalState
  const nextState =
    !codeLensRowsChanged && mergeConflictsEqual(oldState, layoutState) ? layoutState : { ...layoutState, incrementalEdits: emptyIncrementalEdits }
  let finalState = nextState
  if (oldState.lines !== nextState.lines || oldState.uri !== nextState.uri) {
    const textDecorations = await getEditorTextDecorations(nextState)
    // Reuse the previous array when providers return equal decorations, so that
    // the editor stylesheet is not replaced on every keystroke.
    finalState = {
      ...finalState,
      textDecorations: areTextDecorationsEqual(nextState.textDecorations, textDecorations) ? nextState.textDecorations : textDecorations,
    }
  }
  if (nextState.breadcrumbsEnabled && oldState.lines !== nextState.lines && oldState.documentSymbols === nextState.documentSymbols) {
    finalState = { ...finalState, documentSymbols: await getDocumentSymbols(nextState) }
  }
  if (
    newState.deltaX !== nextState.deltaX ||
    newState.gutterWidth !== nextState.gutterWidth ||
    !haveSameVisibleRows(newState, nextState) ||
    shouldUpdateVisibleTextData(oldState, nextState)
  ) {
    const syncIncremental = SyncIncremental.getEnabled()
    const { differences, horizontalVisibleRanges, textInfos } = await EditorText.getVisible(nextState, syncIncremental)
    finalState = {
      ...finalState,
      differences,
      horizontalVisibleRanges,
      textInfos,
    }
  }

  if (!nextState.minimapEnabled && oldState.minimapEnabled) {
    finalState = {
      ...finalState,
      minimapLines: [],
      minimapRevision: finalState.minimapRevision + 1,
    }
  } else if (shouldUpdateMinimapData(oldState, nextState)) {
    const syncIncremental = SyncIncremental.getEnabled()
    const minimapLines = await GetMinimapLines.getMinimapLines(finalState, syncIncremental)
    finalState = {
      ...finalState,
      minimapLines,
      minimapRevision: finalState.minimapRevision + 1,
    }
  }

  if (shouldUpdateBracketMatchData(oldState, finalState)) {
    finalState = {
      ...finalState,
      bracketMatchInfos: await GetVisibleBracketMatches.getVisibleBracketMatches(finalState),
    }
  }

  const documentHighlights = GetVisibleDocumentHighlights.getRetainedDocumentHighlights(oldState, finalState)
  if (
    documentHighlights !== (oldState.documentHighlights || emptyDocumentHighlights) ||
    (documentHighlights.length > 0 && isVisibleTextLayoutChanged(oldState, finalState))
  ) {
    const highlightedState = { ...finalState, documentHighlights }
    finalState = { ...highlightedState, documentHighlightInfos: await GetVisibleDocumentHighlights.getVisibleDocumentHighlights(highlightedState) }
  }

  if (shouldUpdateDiagnosticData(oldState, nextState)) {
    const visualDecorations = await GetVisibleDiagnostics.getVisibleDiagnostics(finalState, finalState.diagnostics ?? [])
    finalState = {
      ...finalState,
      visualDecorations,
    }
  }

  if (oldState.lines !== nextState.lines) {
    finalState = {
      ...finalState,
      lightBulbRowIndex: -1,
      problemsHighlightedRow: -1,
    }
  } else if (GetLightBulbRowIndex.shouldUpdateLightBulb(oldState, nextState)) {
    // Code action providers are queried separately, so that they never delay cursor movement.
    finalState = {
      ...finalState,
      lightBulbRowIndex: GetLightBulbRowIndex.getRetainedLightBulbRowIndex(finalState),
    }
  }

  if (!deferGutterDecorations && (oldState.lines !== nextState.lines || oldState.uri !== nextState.uri)) {
    finalState = {
      ...finalState,
      gutterDecorations: await getEditorGutterDecorations(finalState),
    }
  }

  // Linked editing ranges are rendered as part of the text decoration layer.
  const linkedEditingDom = finalState.linkedEditing ? await getLinkedEditingVirtualDom(finalState) : []
  if ((finalState.textDecorations?.length || 0) > 0 || (oldState.textDecorationDom?.length || 0) > 0 || linkedEditingDom.length > 0) {
    const textDecorationDom = await getTextDecorationsVirtualDom(finalState)
    finalState = { ...finalState, textDecorationDom: linkedEditingDom.length > 0 ? [...textDecorationDom, ...linkedEditingDom] : textDecorationDom }
  }

  if (!shouldUpdateSelectionData(oldState, nextState)) {
    return finalState
  }

  const { cursorInfos, selectionInfos } = await EditorSelection.getVisible(finalState)
  return {
    ...finalState,
    cursorInfos,
    selectionInfos,
  }
}
