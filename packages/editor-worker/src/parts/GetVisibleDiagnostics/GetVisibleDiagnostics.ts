import type { Diagnostic } from '../Diagnostic/Diagnostic.ts'
import * as GetDiagnosticType from '../GetDiagnosticType/GetDiagnosticType.ts'
import * as GetX from '../GetX/GetX.ts'
import * as VisualPosition from '../VisualPosition/VisualPosition.ts'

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
  } = editor
  const startVisualRow = itemHeight ? Math.floor(deltaY / itemHeight) : editor.minLineY || 0
  const getX = (text: string, columnIndex: number): Promise<number> =>
    GetX.getX(text, columnIndex, fontWeight, fontSize, fontFamily, isMonospaceFont, letterSpacing, tabSize, 0, Infinity, charWidth, -deltaX)
  for (const diagnostic of diagnostics) {
    const { columnIndex, endColumnIndex, endRowIndex, rowIndex } = diagnostic
    // endColumnIndex belongs to endRowIndex. A multi-row diagnostic is drawn on its start row,
    // so extend it to the end of that row instead of measuring another line's column.
    const endColumn = endRowIndex > rowIndex ? lines[rowIndex].length : endColumnIndex
    const parts = VisualPosition.getRangeParts(editor, rowIndex, columnIndex, endColumn)
    for (const part of parts) {
      const x = await getX(part.text, part.startColumn)
      const endX = await getX(part.text, part.endColumn)
      visibleDiagnostics.push({
        height: rowHeight,
        type: GetDiagnosticType.getDiagnosticType(diagnostic),
        width: Math.max(charWidth, endX - x),
        x,
        y: (part.visualRow - startVisualRow) * rowHeight,
      })
    }
  }
  return visibleDiagnostics
}
