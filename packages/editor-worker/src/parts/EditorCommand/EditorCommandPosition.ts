import * as Assert from '../Assert/Assert.ts'
import * as EditorViewRows from '../EditorViewRows/EditorViewRows.ts'
import * as GetAccurateColumnIndex from '../GetAccurateColumnIndex/GetAccurateColumnIndex.ts'
import * as GetX from '../GetX/GetX.ts'
import * as VisualPosition from '../VisualPosition/VisualPosition.ts'

const getVisualRowIndex = (editor: any, eventY: number): number => {
  const { deltaY, rowHeight, y } = editor
  return Math.floor((eventY - y + deltaY) / rowHeight)
}

export const isCodeLensAt = (editor: any, eventY: number): boolean => {
  const { viewLineIndices } = editor
  if (!viewLineIndices) {
    return false
  }
  const viewRow = viewLineIndices[getVisualRowIndex(editor, eventY)]
  return typeof viewRow === 'number' && EditorViewRows.isCodeLensRow(viewRow)
}

export const at = async (editor: any, eventX: number, eventY: number) => {
  Assert.object(editor)
  Assert.number(eventX)
  Assert.number(eventY)
  const { charWidth, deltaX, fontFamily, fontSize, fontWeight, gutterWidth = 0, isMonospaceFont, letterSpacing, tabSize, x } = editor
  const visualRowIndex = getVisualRowIndex(editor, eventY)
  if (visualRowIndex < 0) {
    return {
      columnIndex: 0,
      rowIndex: 0,
    }
  }
  const part = VisualPosition.getRowPartAtVisualRow(editor, visualRowIndex)
  const relativeX = Math.max(0, eventX - x - gutterWidth + deltaX)
  const columnIndex = await GetAccurateColumnIndex.getAccurateColumnIndex(
    part.text,
    fontWeight,
    fontSize,
    fontFamily,
    letterSpacing,
    isMonospaceFont,
    charWidth,
    tabSize,
    relativeX,
    editor.rtl,
  )
  return {
    // Positions after the end of a wrapped row would be displayed in the next row.
    columnIndex: part.isLast ? part.start + columnIndex : Math.min(part.start + columnIndex, VisualPosition.getLastColumn(editor, part)),
    rowIndex: part.rowIndex,
  }
}

/**
@deprecated this doesn't account for variable-width characters, gutters, or horizontal scrolling.
*/
export const x = (editor: any, rowIndex: number, columnIndex: number) => {
  const { columnWidth, x } = editor
  return VisualPosition.getVisualColumn(editor, rowIndex, columnIndex) * columnWidth + x
}

export const getCursorX = async (editor: any, rowIndex: number, columnIndex: number): Promise<number> => {
  const { charWidth, deltaX, fontFamily, fontSize, fontWeight, gutterWidth = 0, isMonospaceFont, letterSpacing, tabSize, width, x } = editor
  const { start, text } = VisualPosition.getRowPart(editor, rowIndex, columnIndex)
  const textX = await GetX.getX(
    text,
    columnIndex - start,
    fontWeight,
    fontSize,
    fontFamily,
    isMonospaceFont,
    letterSpacing,
    tabSize,
    0,
    width,
    charWidth,
    0,
    undefined,
    editor.rtl,
  )
  return x + gutterWidth + textX - deltaX
}

export const y = (editor: any, rowIndex: number, columnIndex = 0) => {
  const { deltaY = 0, rowHeight, y } = editor
  const visualRow = VisualPosition.isWrapped(editor) ? VisualPosition.getVisualRowAt(editor, rowIndex, columnIndex) : rowIndex
  const offsetY = (visualRow + 1) * rowHeight + y - deltaY
  return offsetY
}
