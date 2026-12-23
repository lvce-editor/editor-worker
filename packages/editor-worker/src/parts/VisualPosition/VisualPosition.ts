import type { WrapBreaks } from '../WordWrap/WordWrap.ts'
import * as EditorDelta from '../EditorCommand/EditorCommandDelta.ts'
import * as EditorFolding from '../EditorFolding/EditorFolding.ts'
import * as EditorViewRows from '../EditorViewRows/EditorViewRows.ts'
import * as GetLineLength from '../GetLineLength/GetLineLength.ts'

// A visual row of a document row. Rows that do not wrap have one part with the whole line.
export interface RowPart {
  readonly end: number
  readonly isLast: boolean
  readonly rowIndex: number
  readonly start: number
  readonly text: string
  readonly visualRow: number
}

export interface RangePart extends RowPart {
  // Columns relative to the start of the part
  readonly endColumn: number
  readonly startColumn: number
}

interface Position {
  readonly columnIndex: number
  readonly rowIndex: number
}

const getBreaks = (editor: any, rowIndex: number): readonly number[] | undefined => {
  return (editor.wrapBreaks as WrapBreaks | undefined)?.[rowIndex]
}

export const isWrapped = (editor: any): boolean => editor.wrapBreaks !== undefined

// The first visual row of a document row.
export const getVisualRow = (editor: any, rowIndex: number): number => {
  const { foldingRanges = [], viewLineIndices } = editor
  return viewLineIndices?.length > 0
    ? EditorViewRows.getVisualRowForDocumentRow(rowIndex, viewLineIndices)
    : EditorFolding.getVisualRowForDocumentRow(rowIndex, foldingRanges)
}

const getPartIndex = (breaks: readonly number[] | undefined, columnIndex: number): number => {
  if (!breaks) {
    return 0
  }
  let low = 0
  let high = breaks.length
  while (low < high) {
    const middle = Math.floor((low + high) / 2)
    if (breaks[middle] <= columnIndex) {
      low = middle + 1
    } else {
      high = middle
    }
  }
  return low
}

const getPartAt = (editor: any, rowIndex: number, partIndex: number, firstVisualRow: number): RowPart => {
  const line = editor.lines[rowIndex] ?? ''
  const breaks = getBreaks(editor, rowIndex)
  if (!breaks) {
    return { end: line.length, isLast: true, rowIndex, start: 0, text: line, visualRow: firstVisualRow }
  }
  const start = partIndex === 0 ? 0 : breaks[partIndex - 1]
  const end = breaks[partIndex] ?? line.length
  return { end, isLast: partIndex === breaks.length, rowIndex, start, text: line.slice(start, end), visualRow: firstVisualRow + partIndex }
}

// A position between two visual rows belongs to the start of the second one.
export const getRowPart = (editor: any, rowIndex: number, columnIndex: number): RowPart => {
  return getPartAt(editor, rowIndex, getPartIndex(getBreaks(editor, rowIndex), columnIndex), getVisualRow(editor, rowIndex))
}

export const getVisualRowAt = (editor: any, rowIndex: number, columnIndex: number): number => {
  return getVisualRow(editor, rowIndex) + getPartIndex(getBreaks(editor, rowIndex), columnIndex)
}

// The column relative to the start of the visual row.
export const getVisualColumn = (editor: any, rowIndex: number, columnIndex: number): number => {
  const breaks = getBreaks(editor, rowIndex)
  const partIndex = getPartIndex(breaks, columnIndex)
  return breaks && partIndex > 0 ? columnIndex - breaks[partIndex - 1] : columnIndex
}

// The part of the document that is displayed at a visual row, clamped to the document.
export const getRowPartAtVisualRow = (editor: any, visualRow: number): RowPart => {
  const { foldingRanges = [], lines, viewLineIndices } = editor
  const documentRow =
    viewLineIndices?.length > 0
      ? EditorViewRows.getDocumentRowForVisualRow(visualRow, viewLineIndices)
      : EditorFolding.getDocumentRowForVisualRow(visualRow, foldingRanges)
  const rowIndex = Math.max(0, Math.min(documentRow, lines.length - 1))
  const firstVisualRow = getVisualRow(editor, rowIndex)
  const lastPartIndex = getBreaks(editor, rowIndex)?.length ?? 0
  return getPartAt(editor, rowIndex, Math.max(0, Math.min(visualRow - firstVisualRow, lastPartIndex)), firstVisualRow)
}

// The last column at which the cursor is still displayed inside of the part.
export const getLastColumn = (editor: any, { end, isLast, rowIndex, start }: RowPart): number => {
  const line = editor.lines[rowIndex] ?? ''
  return isLast ? GetLineLength.getLineLength(line) : Math.max(start, end - EditorDelta.characterLeft(line, end))
}

// The end of the visual row, or the end of the line when the position is already there.
export const getEndColumn = (editor: any, rowIndex: number, columnIndex: number): number => {
  const lastColumn = getLastColumn(editor, getRowPart(editor, rowIndex, columnIndex))
  return columnIndex < lastColumn ? lastColumn : GetLineLength.getLineLength(editor.lines[rowIndex])
}

export const getVisibleRange = (editor: any): { readonly end: number; readonly start: number } => {
  const { deltaY, itemHeight, visibleViewLineIndices } = editor
  const start = Math.floor(deltaY / itemHeight)
  return { end: start + visibleViewLineIndices.length, start }
}

// One entry for every visible text row, only for editors with wrapped rows.
export const getVisibleRowParts = (editor: any): readonly RowPart[] => {
  const { start } = getVisibleRange(editor)
  const parts: RowPart[] = []
  let partIndex = editor.firstVisiblePartIndex ?? 0
  let previousRowIndex = -1
  for (const [index, viewRow] of editor.visibleViewLineIndices.entries()) {
    if (viewRow < 0) {
      partIndex = 0
      continue
    }
    if (previousRowIndex !== -1) {
      partIndex = viewRow === previousRowIndex ? partIndex + 1 : 0
    }
    previousRowIndex = viewRow
    parts.push(getPartAt(editor, viewRow, partIndex, start + index - partIndex))
  }
  return parts
}

/**
Splits a range inside of a document row at wrap positions. Parts of wrapped rows outside of the
viewport are omitted.
*/
export const getRangeParts = (editor: any, rowIndex: number, startColumnIndex: number, endColumnIndex: number): readonly RangePart[] => {
  const breaks = getBreaks(editor, rowIndex)
  const firstVisualRow = getVisualRow(editor, rowIndex)
  if (!breaks) {
    return [{ ...getPartAt(editor, rowIndex, 0, firstVisualRow), endColumn: endColumnIndex, startColumn: startColumnIndex }]
  }
  const visible = getVisibleRange(editor)
  const first = Math.max(getPartIndex(breaks, startColumnIndex), visible.start - firstVisualRow)
  const last = Math.min(getPartIndex(breaks, Math.max(startColumnIndex, endColumnIndex - 1)), visible.end - 1 - firstVisualRow)
  const parts: RangePart[] = []
  for (let partIndex = first; partIndex <= last; partIndex++) {
    const part = getPartAt(editor, rowIndex, partIndex, firstVisualRow)
    parts.push({
      ...part,
      endColumn: Math.min(endColumnIndex, part.end) - part.start,
      startColumn: Math.max(startColumnIndex, part.start) - part.start,
    })
  }
  return parts
}

/**
Moves a position by visual rows, keeping the column relative to the start of the visual row.
*/
export const moveByVisualRows = (editor: any, rowIndex: number, columnIndex: number, delta: number): Position => {
  const { viewLineIndices } = editor
  const current = getRowPart(editor, rowIndex, columnIndex)
  const direction = Math.sign(delta)
  let { visualRow } = current
  for (let i = 0; i < Math.abs(delta); i++) {
    let next = visualRow + direction
    // Code lenses and merge conflict actions cannot contain the cursor.
    while (viewLineIndices[next] < 0) {
      next += direction
    }
    if (viewLineIndices[next] === undefined) {
      break
    }
    visualRow = next
  }
  if (visualRow === current.visualRow) {
    return { columnIndex: direction < 0 ? 0 : columnIndex, rowIndex }
  }
  const target = getRowPartAtVisualRow(editor, visualRow)
  return {
    columnIndex: Math.min(target.start + columnIndex - current.start, getLastColumn(editor, target)),
    rowIndex: target.rowIndex,
  }
}
