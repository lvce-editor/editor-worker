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
  lineNumbers = true,
  highlightedLine = -1,
  cursorInfos: readonly any[] = [],
  diagnostics: readonly any[] = [],
  visibleLineIndices: readonly number[] = [],
  endOfLineDecorations: readonly { readonly rowIndex: number; readonly text: string }[] = [],
  bracketMatchInfos: readonly any[] = [],
  focused = true,
  visibleViewLineIndices: readonly number[] = [],
  problemsHighlightedRow = -1,
  roundedSelection = false,
  unnecessaryDiagnostics: readonly any[] = [],
  horizontalVisibleRanges: readonly {
    readonly end: number
    readonly rowIndex: number
    readonly segments?: readonly number[]
    readonly start: number
  }[] = [],
  lines: readonly string[] = [],
  tabSize = 2,
  textDecorationDom: readonly VirtualDomNode[] = [],
  rtl = false,
  codeLensRows?: CodeLensRows,
): readonly VirtualDomNode[] => {
  return [
    editorLayersNode,
    ...GetEditorSelectionsVirtualDom.getEditorSelectionsVirtualDom(selectionInfos, focused, roundedSelection),
    ...GetEditorRowsLayerVirtualDom.getEditorRowsVirtualDom(
      textInfos,
      differences,
      lineNumbers,
      highlightedLine,
      visibleLineIndices,
      endOfLineDecorations,
      visibleViewLineIndices,
      problemsHighlightedRow,
      unnecessaryDiagnostics,
      horizontalVisibleRanges,
      lines,
      tabSize,
      rtl,
      codeLensRows,
    ),
    ...GetEditorCursorsVirtualDom.getEditorCursorsVirtualDom(cursorInfos, focused),
    ...GetEditorDiagnosticsVirtualDom.getEditorDiagnosticsVirtualDom(diagnostics, bracketMatchInfos, textDecorationDom),
  ]
}
