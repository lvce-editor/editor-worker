import type { CodeLensRows } from '../EditorCodeLens/EditorCodeLens.ts'
import type { VirtualDomNode } from '../VirtualDomNode/VirtualDomNode.ts'
import * as DomEventListenerFunctions from '../DomEventListenerFunctions/DomEventListenerFunctions.ts'
import * as GetEditorRowsVirtualDom from '../GetEditorRowsVirtualDom/GetEditorRowsVirtualDom.ts'
import * as VirtualDomElements from '../VirtualDomElements/VirtualDomElements.ts'

export const getEditorRowsVirtualDom = (
  textInfos: readonly any[],
  differences: readonly number[],
  {
    codeLensRows,
    endOfLineDecorations = [],
    highlightedLine = -1,
    horizontalVisibleRanges = [],
    lineNumbers = true,
    lines = [],
    problemsHighlightedRow = -1,
    rtl = false,
    tabSize = 2,
    unnecessaryDiagnostics = [],
    visibleLineIndices = [],
    visibleViewLineIndices = [],
  }: {
    readonly lineNumbers?: boolean
    readonly highlightedLine?: number
    readonly visibleLineIndices?: readonly number[]
    readonly endOfLineDecorations?: readonly { readonly rowIndex: number; readonly text: string }[]
    readonly visibleViewLineIndices?: readonly number[]
    readonly problemsHighlightedRow?: number
    readonly unnecessaryDiagnostics?: readonly any[]
    readonly horizontalVisibleRanges?: readonly {
      readonly end: number
      readonly rowIndex: number
      readonly segments?: readonly number[]
      readonly start: number
    }[]
    readonly lines?: readonly string[]
    readonly tabSize?: number
    readonly rtl?: boolean
    readonly codeLensRows?: CodeLensRows | undefined
  } = {},
): readonly VirtualDomNode[] => {
  const rowsDom = GetEditorRowsVirtualDom.getEditorRowsVirtualDom(textInfos, differences, {
    charWidth: 1,
    codeLensRows,
    deltaX: 0,
    diagnostics: unnecessaryDiagnostics,
    endOfLineDecorations,
    highlightedLine,
    horizontalVirtualizationThreshold: 500,
    horizontalVisibleRanges,
    lineNumbers,
    lines,
    problemsHighlightedRow,
    rtl,
    tabSize,
    visibleLineIndices,
    visibleViewLineIndices,
    width: Infinity,
  })
  return [
    {
      childCount: visibleViewLineIndices.length || textInfos.length,
      className: 'EditorRows',
      onMouseDown: DomEventListenerFunctions.HandleMouseDown,
      onPointerDown: DomEventListenerFunctions.HandlePointerDown,
      type: VirtualDomElements.Div,
    },
    ...rowsDom,
  ]
}
