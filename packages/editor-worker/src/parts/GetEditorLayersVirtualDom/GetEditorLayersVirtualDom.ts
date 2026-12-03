import type { CodeLensRows } from '../EditorCodeLens/EditorCodeLens.ts'
import type { VirtualDomNode } from '../VirtualDomNode/VirtualDomNode.ts'
import * as GetEditorCursorsVirtualDom from '../GetEditorCursorsVirtualDom/GetEditorCursorsVirtualDom.ts'
import * as GetEditorDiagnosticsVirtualDom from '../GetEditorDiagnosticsVirtualDom/GetEditorDiagnosticsVirtualDom.ts'
import * as GetEditorRowsLayerVirtualDom from '../GetEditorRowsLayerVirtualDom/GetEditorRowsLayerVirtualDom.ts'
import * as GetEditorSelectionsVirtualDom from '../GetEditorSelectionsVirtualDom/GetEditorSelectionsVirtualDom.ts'
import * as VirtualDomElements from '../VirtualDomElements/VirtualDomElements.ts'

const editorLayersNode: VirtualDomNode = {
  childCount: 4,
  className: 'EditorLayers',
  type: VirtualDomElements.Div,
}

export const getEditorLayersVirtualDom = (
  selectionInfos: readonly any[],
  textInfos: readonly any[],
  differences: readonly number[],
  {
    bracketMatchInfos = [],
    codeLensRows,
    cursorInfos = [],
    diagnostics = [],
    endOfLineDecorations = [],
    focused = true,
    highlightedLine = -1,
    horizontalVisibleRanges = [],
    lineNumbers = true,
    lines = [],
    problemsHighlightedRow = -1,
    roundedSelection = false,
    rtl = false,
    tabSize = 2,
    textDecorationDom = [],
    unnecessaryDiagnostics = [],
    visibleLineIndices = [],
    visibleViewLineIndices = [],
  }: {
    readonly lineNumbers?: boolean
    readonly highlightedLine?: number
    readonly cursorInfos?: readonly any[]
    readonly diagnostics?: readonly any[]
    readonly visibleLineIndices?: readonly number[]
    readonly endOfLineDecorations?: readonly { readonly rowIndex: number; readonly text: string }[]
    readonly bracketMatchInfos?: readonly any[]
    readonly focused?: boolean
    readonly visibleViewLineIndices?: readonly number[]
    readonly problemsHighlightedRow?: number
    readonly roundedSelection?: boolean
    readonly unnecessaryDiagnostics?: readonly any[]
    readonly horizontalVisibleRanges?: readonly {
      readonly end: number
      readonly rowIndex: number
      readonly segments?: readonly number[]
      readonly start: number
    }[]
    readonly lines?: readonly string[]
    readonly tabSize?: number
    readonly textDecorationDom?: readonly VirtualDomNode[]
    readonly rtl?: boolean
    readonly codeLensRows?: CodeLensRows | undefined
  } = {},
): readonly VirtualDomNode[] => {
  return [
    editorLayersNode,
    ...GetEditorSelectionsVirtualDom.getEditorSelectionsVirtualDom(selectionInfos, focused, roundedSelection),
    ...GetEditorRowsLayerVirtualDom.getEditorRowsVirtualDom(textInfos, differences, {
      codeLensRows,
      endOfLineDecorations,
      highlightedLine,
      horizontalVisibleRanges,
      lineNumbers,
      lines,
      problemsHighlightedRow,
      rtl,
      tabSize,
      unnecessaryDiagnostics,
      visibleLineIndices,
      visibleViewLineIndices,
    }),
    ...GetEditorCursorsVirtualDom.getEditorCursorsVirtualDom(cursorInfos, focused),
    ...GetEditorDiagnosticsVirtualDom.getEditorDiagnosticsVirtualDom(diagnostics, bracketMatchInfos, textDecorationDom),
  ]
}
