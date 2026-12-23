import { ViewletCommand } from '@lvce-editor/constants'
import type { EditorState } from '../State/State.ts'
import * as DiffAdditionalFocus from '../DiffAdditionalFocus/DiffAdditionalFocus.ts'
import * as DiffCss from '../DiffCss/DiffCss.ts'
import * as DiffFocus from '../DiffFocus/DiffFocus.ts'
import * as Editors from '../EditorStates/EditorStates.ts'
import { emptyIncrementalEdits } from '../EmptyIncrementalEdits/EmptyIncrementalEdits.ts'
import * as GetBracketMatchesVirtualDom from '../GetBracketMatchesVirtualDom/GetBracketMatchesVirtualDom.ts'
import * as GetCursorsVirtualDom from '../GetCursorsVirtualDom/GetCursorsVirtualDom.ts'
import * as GetDiagnosticsVirtualDom from '../GetDiagnosticsVirtualDom/GetDiagnosticsVirtualDom.ts'
import * as GetDocumentHighlightsVirtualDom from '../GetDocumentHighlightsVirtualDom/GetDocumentHighlightsVirtualDom.ts'
import * as GetEditorGutterVirtualDom from '../GetEditorGutterVirtualDom/GetEditorGutterVirtualDom.ts'
import * as GetEditorRowsVirtualDom from '../GetEditorRowsVirtualDom/GetEditorRowsVirtualDom.ts'
import { getGutterInfos } from '../GetGutterInfos/GetGutterInfos.ts'
import { getPrimaryCursorRowIndex } from '../GetPrimaryCursorRowIndex/GetPrimaryCursorRowIndex.ts'
import * as GetSelectionsVirtualDom from '../GetSelectionsVirtualDom/GetSelectionsVirtualDom.ts'
import * as RenderAdditionalFocusContext from '../RenderAdditionalFocusContext/RenderAdditionalFocusContext.ts'
import { renderCss as renderCssCommand } from '../RenderCss/RenderCss.ts'
import * as RenderGeneration from '../RenderGeneration/RenderGeneration.ts'
import { renderWidgets as renderWidgetsCommand } from '../RenderWidgets/RenderWidgets.ts'

const renderLines = {
  apply(oldState: EditorState, newState: EditorState) {
    const { incrementalEdits } = newState
    if (incrementalEdits !== emptyIncrementalEdits) {
      return [/* method */ 'setIncrementalEdits', /* incrementalEdits */ incrementalEdits]
    }
    const { diagnostics = [], differences, endOfLineDecorations, textInfos } = newState
    const { highlightedLine, visibleLineIndices, visibleViewLineIndices } = newState
    const dom = GetEditorRowsVirtualDom.getEditorRowsVirtualDom(textInfos, differences, {
      charWidth: newState.charWidth,
      codeLensRows: newState.codeLensRows,
      deltaX: newState.deltaX,
      diagnostics,
      endOfLineDecorations,
      highlightedLine,
      horizontalVirtualizationThreshold: newState.horizontalVirtualizationThreshold,
      horizontalVisibleRanges: newState.horizontalVisibleRanges,
      lineNumbers: true,
      lines: newState.lines,
      problemsHighlightedRow: newState.problemsHighlightedRow,
      rtl: newState.rtl,
      tabSize: newState.tabSize,
      visibleLineIndices,
      visibleViewLineIndices,
      width: newState.width,
    })
    return [/* method */ 'setText', dom]
  },
  isEqual: (oldState: EditorState, newState: EditorState) =>
    oldState.lines === newState.lines &&
    oldState.codeLensRows === newState.codeLensRows &&
    oldState.foldingRanges === newState.foldingRanges &&
    oldState.visibleViewLineIndices === newState.visibleViewLineIndices &&
    oldState.tokenizerId === newState.tokenizerId &&
    oldState.minLineY === newState.minLineY &&
    oldState.decorations === newState.decorations &&
    oldState.embeds === newState.embeds &&
    oldState.endOfLineDecorations === newState.endOfLineDecorations &&
    oldState.diagnostics === newState.diagnostics &&
    oldState.deltaX === newState.deltaX &&
    oldState.charWidth === newState.charWidth &&
    oldState.tabSize === newState.tabSize &&
    oldState.rtl === newState.rtl &&
    oldState.gutterWidth === newState.gutterWidth &&
    oldState.horizontalVirtualizationThreshold === newState.horizontalVirtualizationThreshold &&
    oldState.fontFamily === newState.fontFamily &&
    oldState.fontSize === newState.fontSize &&
    oldState.fontWeight === newState.fontWeight &&
    oldState.letterSpacing === newState.letterSpacing &&
    oldState.isMonospaceFont === newState.isMonospaceFont &&
    oldState.width === newState.width &&
    oldState.highlightedLine === newState.highlightedLine &&
    oldState.problemsHighlightedRow === newState.problemsHighlightedRow &&
    oldState.debugEnabled === newState.debugEnabled,
}

const renderSelections = {
  apply: (oldState: any, newState: any) => {
    const { cursorInfos = [], selectionInfos = [] } = newState
    const cursorsDom = newState.focused ? GetCursorsVirtualDom.getCursorsVirtualDom(cursorInfos) : []
    const selectionsDom = GetSelectionsVirtualDom.getSelectionsVirtualDom(selectionInfos, newState.focused, newState.roundedSelection)
    return [/* method */ 'setSelections', cursorsDom, selectionsDom]
  },
  isEqual: (oldState: any, newState: any) =>
    oldState.cursorInfos === newState.cursorInfos &&
    oldState.selectionInfos === newState.selectionInfos &&
    oldState.focused === newState.focused &&
    oldState.roundedSelection === newState.roundedSelection,
}

const renderCss = {
  apply: (oldState: EditorState, newState: EditorState) => renderCssCommand(oldState, newState, false),
  isEqual: (oldState: EditorState, newState: EditorState) =>
    DiffCss.isEqual(oldState, newState) &&
    oldState.deltaX === newState.deltaX &&
    oldState.longestLineWidth === newState.longestLineWidth &&
    oldState.minimumSliderSize === newState.minimumSliderSize &&
    oldState.width === newState.width,
}

const renderFocus = {
  apply: (oldState: EditorState, newState: EditorState) => [/* method */ 'setFocused', newState.focused],
  isEqual: DiffFocus.isEqual,
}

const renderFocusContext = {
  apply: (oldState: EditorState, newState: EditorState) => [ViewletCommand.SetFocusContext, newState.uid, newState.focus, 0, newState.uid, 'Editor'],
  isEqual: (oldState: EditorState, newState: EditorState) => oldState.focus === newState.focus,
}

const renderAdditionalFocusContext = {
  apply: RenderAdditionalFocusContext.renderAdditionalFocusContext,
  isEqual: DiffAdditionalFocus.isEqual,
}

const renderDecorations = {
  apply(oldState: EditorState, newState: EditorState) {
    const textDecorationsDom = newState.textDecorationDom || []
    const diagnosticsDom = GetDiagnosticsVirtualDom.getDiagnosticsVirtualDom(newState.visualDecorations || [])
    const bracketMatchesDom = GetBracketMatchesVirtualDom.getBracketMatchesVirtualDom(newState.bracketMatchInfos || [])
    const documentHighlightsDom = GetDocumentHighlightsVirtualDom.getDocumentHighlightsVirtualDom(newState.documentHighlightInfos)
    const dom = [...diagnosticsDom, ...bracketMatchesDom, ...documentHighlightsDom, ...textDecorationsDom]
    return ['setDecorationsDom', dom]
  },
  isEqual: (oldState: EditorState, newState: EditorState) =>
    oldState.visualDecorations === newState.visualDecorations &&
    oldState.bracketMatchInfos === newState.bracketMatchInfos &&
    oldState.documentHighlightInfos === newState.documentHighlightInfos &&
    oldState.textDecorationDom === newState.textDecorationDom,
}

const renderGutterInfo = {
  apply(oldState: EditorState, newState: EditorState) {
    const {
      breakPoints,
      firstVisiblePartIndex,
      gutterDecorations,
      highlightActiveLineNumber,
      lightBulbRowIndex,
      lineNumbers,
      maxLineY,
      minLineY,
      primarySelectionIndex,
      selections,
      visibleLineIndices,
      visibleViewLineIndices = [],
    } = newState
    if (!lineNumbers && lightBulbRowIndex === -1 && breakPoints.length === 0 && gutterDecorations.length === 0) {
      return ['renderGutter', []]
    }
    const gutterLineIndices = visibleViewLineIndices.length > 0 ? visibleViewLineIndices : visibleLineIndices
    const gutterInfos = getGutterInfos(
      minLineY,
      maxLineY,
      breakPoints,
      lineNumbers,
      gutterLineIndices,
      lightBulbRowIndex,
      gutterDecorations,
      firstVisiblePartIndex,
    )
    const primaryCursorRowIndex = getPrimaryCursorRowIndex(selections, primarySelectionIndex)
    const activeLineNumber = highlightActiveLineNumber ? primaryCursorRowIndex + 1 : -1
    const dom = GetEditorGutterVirtualDom.getEditorGutterVirtualDom(gutterInfos, activeLineNumber)
    return ['renderGutter', dom]
  },
  isEqual: (oldState: EditorState, newState: EditorState) =>
    oldState.breakPoints === newState.breakPoints &&
    oldState.gutterDecorations === newState.gutterDecorations &&
    oldState.lightBulbRowIndex === newState.lightBulbRowIndex &&
    oldState.foldingRanges === newState.foldingRanges &&
    oldState.highlightActiveLineNumber === newState.highlightActiveLineNumber &&
    oldState.lineNumbers === newState.lineNumbers &&
    oldState.minLineY === newState.minLineY &&
    oldState.maxLineY === newState.maxLineY &&
    oldState.visibleViewLineIndices === newState.visibleViewLineIndices &&
    (!newState.highlightActiveLineNumber ||
      getPrimaryCursorRowIndex(oldState.selections, oldState.primarySelectionIndex) ===
        getPrimaryCursorRowIndex(newState.selections, newState.primarySelectionIndex)),
}

const renderWidgets = {
  apply: renderWidgetsCommand,
  isEqual: (oldState: any, newState: any) => oldState.widgets === newState.widgets && oldState.widgetRevision === newState.widgetRevision,
  multiple: true,
}

const render = [
  renderLines,
  renderSelections,
  renderCss,
  renderFocus,
  renderDecorations,
  renderGutterInfo,
  renderWidgets,
  renderFocusContext,
  renderAdditionalFocusContext,
]

export const renderEditor = async (id: number) => {
  const instance = Editors.get(id)
  if (!instance) {
    return []
  }
  const { newState, oldState } = instance
  const commands = []
  Editors.set(id, newState, newState)
  RenderGeneration.increment(newState.lifecycle)
  for (const item of render) {
    if (item.isEqual(oldState, newState)) {
      continue
    }
    const result = await item.apply(oldState, newState)
    // @ts-ignore
    if (item.multiple) {
      commands.push(...result)
    } else if (result.length > 0) {
      commands.push(result)
    }
  }
  return commands
}
