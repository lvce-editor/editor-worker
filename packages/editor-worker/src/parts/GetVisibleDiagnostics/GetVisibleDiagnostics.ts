import type { Diagnostic } from '../Diagnostic/Diagnostic.ts'
import * as EditorViewRows from '../EditorViewRows/EditorViewRows.ts'
import * as GetDiagnosticType from '../GetDiagnosticType/GetDiagnosticType.ts'
import * as GetX from '../GetX/GetX.ts'

export const getVisibleDiagnostics = async (editor: any, diagnostics: readonly Diagnostic[]): Promise<readonly any[]> => {
  const visibleDiagnostics = []
  const {
    charWidth,
    deltaX = 0,
    deltaY,
    fontFamily,
    fontSize,
    fontWeight,
    isMonospaceFont,
    itemHeight,
    letterSpacing,
    lines,
    rowHeight,
    tabSize,
    viewLineIndices,
  } = editor
  const startVisualRow = itemHeight ? Math.floor(deltaY / itemHeight) : editor.minLineY || 0
  for (const diagnostic of diagnostics) {
    const { columnIndex, endColumnIndex, endRowIndex, rowIndex } = diagnostic
    const endLineDifference = -deltaX
    const halfCursorWidth = 0
    const x = await GetX.getX(
      lines[rowIndex],
      columnIndex,
      fontWeight,
      fontSize,
      fontFamily,
      isMonospaceFont,
      letterSpacing,
      tabSize,
      halfCursorWidth,
      Infinity,
      charWidth,
      endLineDifference,
    )
    // endColumnIndex belongs to endRowIndex. A multi-row diagnostic is drawn on its start row,
    // so extend it to the end of that row instead of measuring another line's column.
    const endColumn = endRowIndex > rowIndex ? lines[rowIndex].length : endColumnIndex
    const endX = await GetX.getX(
      lines[rowIndex],
      endColumn,
      fontWeight,
      fontSize,
      fontFamily,
      isMonospaceFont,
      letterSpacing,
      tabSize,
      halfCursorWidth,
      Infinity,
      charWidth,
      endLineDifference,
    )
    const diagnosticWidth = Math.max(charWidth, endX - x)
    const visualRow = viewLineIndices ? EditorViewRows.getVisualRowForDocumentRow(rowIndex, viewLineIndices) : rowIndex
    const y = (visualRow - startVisualRow) * rowHeight
    visibleDiagnostics.push({
      height: rowHeight,
      type: GetDiagnosticType.getDiagnosticType(diagnostic),
      width: diagnosticWidth,
      x,
      y,
    })
  }
  return visibleDiagnostics
}
