import type { Diagnostic } from '../Diagnostic/Diagnostic.ts'
import * as EditorPosition from '../EditorCommand/EditorCommandPosition.ts'
import * as GetDiagnosticHoverDetail from '../GetDiagnosticHoverDetail/GetDiagnosticHoverDetail.ts'
import * as MeasureTextHeight from '../MeasureTextHeight/MeasureTextHeight.ts'

const maximumWidth = 600
const maximumHeight = 300
const horizontalPadding = 18

export const getDiagnosticHoverInfo = async (editor: any, diagnostic: Diagnostic) => {
  const { columnIndex, message, rowIndex } = diagnostic
  const width = Math.min(maximumWidth, editor.width)
  const detail = GetDiagnosticHoverDetail.getDiagnosticHoverDetail(diagnostic)
  const diagnosticText = detail ? `${message} ${detail}` : message
  const measuredHeight = await MeasureTextHeight.measureTextBlockHeight(
    diagnosticText,
    editor.fontFamily,
    editor.fontSize,
    `${editor.rowHeight}px`,
    width - horizontalPadding,
  )
  const height = Math.min(measuredHeight + 10, maximumHeight, editor.height)
  const positionX = EditorPosition.x(editor, rowIndex, columnIndex) - (editor.deltaX || 0)
  const x = Math.max(editor.x, Math.min(positionX, editor.x + editor.width - width))
  const rowBottom = EditorPosition.y(editor, rowIndex, columnIndex)
  const y = rowBottom + height <= editor.y + editor.height ? rowBottom : Math.max(editor.y, rowBottom - editor.rowHeight - height)
  return {
    diagnostics: [diagnostic],
    documentation: '',
    documentationVirtualDom: [],
    height,
    lineInfos: [],
    width,
    x,
    y,
  }
}
