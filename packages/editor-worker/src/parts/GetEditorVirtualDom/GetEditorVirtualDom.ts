import type { EditorVirtualDomOptions } from '../EditorVirtualDomOptions/EditorVirtualDomOptions.ts'
import type { VirtualDomNode } from '../VirtualDomNode/VirtualDomNode.ts'
import * as AriaBoolean from '../AriaBoolean/AriaBoolean.ts'
import * as AriaRoles from '../AriaRoles/AriaRoles.ts'
import * as ClassNames from '../ClassNames/ClassNames.ts'
import { combineWhitespaceTokens as combineTokens } from '../CombineWhitespaceTokens/CombineWhitespaceTokens.ts'
import * as DefinitionLinkDecoration from '../DefinitionLinkDecoration/DefinitionLinkDecoration.ts'
import * as DomEventListenerFunctions from '../DomEventListenerFunctions/DomEventListenerFunctions.ts'
import * as GetDocumentHighlightsVirtualDom from '../GetDocumentHighlightsVirtualDom/GetDocumentHighlightsVirtualDom.ts'
import * as GetEditorBreadcrumbsVirtualDom from '../GetEditorBreadcrumbsVirtualDom/GetEditorBreadcrumbsVirtualDom.ts'
import * as GetEditorContentVirtualDom from '../GetEditorContentVirtualDom/GetEditorContentVirtualDom.ts'
import * as GetEditorGutterLayerVirtualDom from '../GetEditorGutterLayerVirtualDom/GetEditorGutterLayerVirtualDom.ts'
import { getGutterInfos } from '../GetGutterInfos/GetGutterInfos.ts'
import { getPrimaryCursorRowIndex } from '../GetPrimaryCursorRowIndex/GetPrimaryCursorRowIndex.ts'
import * as VirtualDomElements from '../VirtualDomElements/VirtualDomElements.ts'
import { text } from '../VirtualDomHelpers/VirtualDomHelpers.ts'

const textEditorErrorIconNode: VirtualDomNode = {
  childCount: 0,
  className: ClassNames.TextEditorErrorIcon,
  type: VirtualDomElements.Div,
}

const textEditorErrorMessageNode: VirtualDomNode = {
  childCount: 1,
  className: 'TextEditorErrorMessage',
  type: VirtualDomElements.Div,
}

const getMinimapVirtualDom = (
  minimapEnabled: boolean,
  minimapLines: readonly (readonly (number | string)[])[],
  minLineY: number,
  breadcrumbsEnabled: boolean,
): readonly VirtualDomNode[] => {
  if (!minimapEnabled) {
    return []
  }
  return [
    {
      ariaHidden: AriaBoolean.True,
      childCount: 0,
      className: breadcrumbsEnabled ? 'EditorMinimap EditorBreadcrumbsOffset' : 'EditorMinimap',
      'data-lineCount': minimapLines.length,
      'data-visibleStart': minLineY,
      type: VirtualDomElements.Div,
    },
  ]
}

export const getEditorVirtualDom = (
  {
    bracketMatchInfos = [],
    breadcrumbFileIcon = '',
    breadcrumbsEnabled = false,
    breakPoints = [],
    codeLensRows,
    combineWhitespaceTokens = false,
    cursorInfos = [],
    decorations = [],
    diagnostics: fallbackDiagnostics = [],
    differences,
    documentHighlightInfos,
    documentSymbols = [],
    endOfLineDecorations = [],
    firstVisiblePartIndex = 0,
    focused = true,
    gutterDecorations = [],
    gutterInfos = [],
    highlightActiveLineNumber = true,
    highlightedLine = -1,
    horizontalVisibleRanges = [],
    lightBulbRowIndex = -1,
    lineNumbers = true,
    lines = [],
    loadError = '',
    maxLineY = 0,
    minimapEnabled = false,
    minimapLines = [],
    minLineY = 0,
    primarySelectionIndex = 0,
    problemsHighlightedRow = -1,
    roundedSelection = false,
    rtl = false,
    scrollBarDiagnostics: fallbackScrollBarDiagnostics = [],
    scrollBarHeight = 0,
    scrollBarWidth: fallbackScrollBarWidth = 0,
    selectionInfos = [],
    selections = new Uint32Array(),
    tabSize = 2,
    textDecorationDom = [],
    textInfos,
    uid,
    unnecessaryDiagnostics: fallbackUnnecessaryDiagnostics = [],
    uri = '',
    visibleLineIndices,
    visibleViewLineIndices = [],
    workspaceUri = '',
  }: EditorVirtualDomOptions,
  {
    diagnostics = fallbackDiagnostics,
    scrollBarDiagnostics = fallbackScrollBarDiagnostics,
    scrollBarLeft = 0,
    scrollBarWidth = fallbackScrollBarWidth,
    unnecessaryDiagnostics = fallbackUnnecessaryDiagnostics,
  }: Pick<EditorVirtualDomOptions, 'diagnostics' | 'scrollBarDiagnostics' | 'scrollBarLeft' | 'scrollBarWidth' | 'unnecessaryDiagnostics'> = {},
): readonly VirtualDomNode[] => {
  if (loadError) {
    return [
      {
        childCount: 2,
        className: ClassNames.TextEditorError,
        'data-uid': uid,
        role: AriaRoles.Code,
        type: VirtualDomElements.Div,
      },
      textEditorErrorIconNode,
      textEditorErrorMessageNode,
      text(loadError),
    ]
  }
  const gutterLineIndices = visibleViewLineIndices.length > 0 ? visibleViewLineIndices : visibleLineIndices
  const visibleGutterInfos =
    visibleLineIndices || breakPoints.length > 0 || gutterDecorations.length > 0
      ? getGutterInfos(minLineY, maxLineY, breakPoints, lineNumbers, gutterLineIndices, lightBulbRowIndex, gutterDecorations, firstVisiblePartIndex)
      : gutterInfos
  const showGutter = lineNumbers || breakPoints.length > 0 || lightBulbRowIndex >= 0 || gutterDecorations.length > 0
  const primaryCursorRowIndex = getPrimaryCursorRowIndex(selections, primarySelectionIndex)
  const activeLineNumber = highlightActiveLineNumber ? primaryCursorRowIndex + 1 : -1
  const gutterDom = showGutter
    ? GetEditorGutterLayerVirtualDom.getEditorGutterVirtualDom(visibleGutterInfos, activeLineNumber, breadcrumbsEnabled)
    : []
  const minimapDom = getMinimapVirtualDom(minimapEnabled, minimapLines, minLineY, breadcrumbsEnabled)
  const breadcrumbsDom = breadcrumbsEnabled
    ? GetEditorBreadcrumbsVirtualDom.getEditorBreadcrumbsVirtualDom({
        breadcrumbFileIcon,
        breadcrumbsEnabled,
        documentSymbols,
        lines,
        primarySelectionIndex,
        selections,
        uri,
        workspaceUri,
      })
    : []
  return [
    {
      childCount: (showGutter ? 2 : 1) + (minimapEnabled ? 1 : 0) + (breadcrumbsEnabled ? 1 : 0),
      className: ClassNames.Editor,
      'data-uid': uid,
      onContextMenu: DomEventListenerFunctions.HandleContextMenu,
      onMouseOut: DomEventListenerFunctions.HandleMouseOut,
      onMouseOver: DomEventListenerFunctions.HandleMouseOver,
      role: AriaRoles.Code,
      type: VirtualDomElements.Div,
    },
    ...breadcrumbsDom,
    ...gutterDom,
    ...GetEditorContentVirtualDom.getEditorContentVirtualDom({
      bracketMatchInfos,
      breadcrumbsEnabled,
      ...(codeLensRows && { codeLensRows }),
      cursorInfos,
      definitionLinkActive: DefinitionLinkDecoration.has(decorations),
      diagnostics,
      differences,
      endOfLineDecorations,
      focused,
      highlightedLine,
      horizontalVisibleRanges,
      lineNumbers,
      lines,
      problemsHighlightedRow,
      roundedSelection,
      rtl,
      scrollBarDiagnostics,
      scrollBarHeight,
      scrollBarLeft,
      scrollBarWidth,
      selectionInfos,
      tabSize,
      textDecorationDom: documentHighlightInfos?.length
        ? [...GetDocumentHighlightsVirtualDom.getDocumentHighlightsVirtualDom(documentHighlightInfos), ...textDecorationDom]
        : textDecorationDom,
      textInfos: combineWhitespaceTokens ? textInfos.map(combineTokens) : textInfos,
      unnecessaryDiagnostics,
      visibleLineIndices: visibleLineIndices || [],
      visibleViewLineIndices,
    }),
    ...minimapDom,
  ]
}
