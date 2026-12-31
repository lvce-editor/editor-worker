import type { Diagnostic } from '../Diagnostic/Diagnostic.ts'
import type { ScrollBarDiagnostic } from '../ScrollbarDiagnostic/ScrollBarDiagnostic.ts'
import * as VisualPosition from '../VisualPosition/VisualPosition.ts'

export const getScrollBarDiagnostics = (editor: any, diagnostics: readonly Diagnostic[]): readonly ScrollBarDiagnostic[] => {
  const height = editor.height || 0
  const lineCount = Math.max(editor.viewLineIndices?.length || editor.lines?.length || 0, 1)
  const markerHeight = 3
  const rowHeight = editor.rowHeight || 0
  // A document shorter than the editor only spans its own rows, so its markers are spaced by row height.
  // Longer documents keep the proportional placement over the whole editor height.
  const trackHeight = rowHeight > 0 ? Math.min(height, lineCount * rowHeight) : height
  const scrollBarDecorations: ScrollBarDiagnostic[] = Array.from(diagnostics, (diagnostic) => ({
    height: markerHeight,
    top: Math.min(
      Math.round(
        ((editor.viewLineIndices ? VisualPosition.getVisualRowAt(editor, diagnostic.rowIndex, diagnostic.columnIndex) : diagnostic.rowIndex) /
          lineCount) *
          trackHeight,
      ),
      Math.max(height - markerHeight, 0),
    ),
    type: diagnostic.type,
  }))
  return scrollBarDecorations
}
