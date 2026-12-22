import * as Bidi from '../Bidi/Bidi.ts'
import * as GetSelectionPairs from '../GetSelectionPairs/GetSelectionPairs.ts'
import * as GetX from '../GetX/GetX.ts'
import * as MeasureBidi from '../MeasureBidi/MeasureBidi.ts'
import * as MeasureTextWidth from '../MeasureTextWidth/MeasureTextWidth.ts'
import * as Px from '../Px/Px.ts'
import { getCachedLineWidth } from '../UpdateHorizontalLayout/UpdateHorizontalLayout.ts'
import * as VisualPosition from '../VisualPosition/VisualPosition.ts'

export const fromRange = (startRowIndex: number, startColumnIndex: number, endRowIndex: number, endColumnIndex: number) => {
  return new Uint32Array([startRowIndex, startColumnIndex, endRowIndex, endColumnIndex])
}

export const fromRanges = (...items: any[]) => {
  return new Uint32Array(items.flat())
}

export const alloc = (length: number) => {
  return new Uint32Array(length)
}

export const clone = (selections: any[]) => {
  return alloc(selections.length)
}

export const map = (selections: any[], fn: any) => {
  const newSelections = clone(selections)
  for (let i = 0; i < newSelections.length; i += 4) {
    const [selectionStartRow, selectionStartColumn, selectionEndRow, selectionEndColumn] = GetSelectionPairs.getSelectionPairs(selections, i)
    fn(newSelections, i, selectionStartRow, selectionStartColumn, selectionEndRow, selectionEndColumn)
  }
  return newSelections
}

export const forEach = (selections: any[], fn: any) => {
  for (let i = 0; i < selections.length; i += 4) {
    const selectionStartRow = selections[i]
    const selectionStartColumn = selections[i + 1]
    const selectionEndRow = selections[i + 2]
    const selectionEndColumn = selections[i + 3]
    fn(selectionStartRow, selectionStartColumn, selectionEndRow, selectionEndColumn)
  }
}

export const moveRangeToPosition = (selections: any[] | Uint32Array, i: number, rowIndex: number, columnIndex: number) => {
  selections[i] = selections[i + 2] = rowIndex
  selections[i + 1] = selections[i + 3] = columnIndex
}

export const isEmpty = (selectionStartRow: number, selectionStartColumn: number, selectionEndRow: number, selectionEndColumn: number) => {
  return selectionStartRow === selectionEndRow && selectionStartColumn === selectionEndColumn
}

const isSelectionSingleLine = (selectionStartRow: number, selectionStartColumn: number, selectionEndRow: number, selectionEndColumn: number) => {
  return selectionStartRow === selectionEndRow
}

const isEverySelection = (selections: any[], fn: any) => {
  for (let i = 0; i < selections.length; i += 4) {
    const selectionStartRow = selections[i]
    const selectionStartColumn = selections[i + 1]
    const selectionEndRow = selections[i + 2]
    const selectionEndColumn = selections[i + 3]
    if (!fn(selectionStartRow, selectionStartColumn, selectionEndRow, selectionEndColumn)) {
      return false
    }
  }
  return true
}

export const isEverySelectionEmpty = (selections: any[]) => {
  return isEverySelection(selections, isEmpty)
}

export const isEverySelectionSingleLine = (selections: any[]) => {
  return isEverySelection(selections, isSelectionSingleLine)
}

export const from = (array: any[], getSelection: any) => {
  const newSelections = alloc(array.length * 4)
  let i = 0
  for (const item of array) {
    const { end, start } = getSelection(item)
    newSelections[i++] = start.rowIndex
    newSelections[i++] = start.columnIndex
    newSelections[i++] = end.rowIndex
    newSelections[i++] = end.columnIndex
  }
  return newSelections
}

export const push = (selections: any[], startRowIndex: number, startColumnIndex: number, endRowIndex: number, endColumnIndex: number) => {
  const oldLength = selections.length
  const newSelections = alloc(oldLength + 4)
  newSelections.set(selections)
  newSelections[oldLength + 1] = startRowIndex
  newSelections[oldLength + 2] = startColumnIndex
  newSelections[oldLength + 3] = endRowIndex
  newSelections[oldLength + 4] = endColumnIndex
  return newSelections
}

// TODO maybe only accept sorted selection edits in the first place

const emptyCursors: any[] = []

const getCursorArray = (visibleCursors: any, isFocused: any) => {
  if (!isFocused) {
    return emptyCursors
  }
  const cursorArray = []
  for (let i = 0; i < visibleCursors.length; i += 2) {
    const x = visibleCursors[i]
    const y = visibleCursors[i + 1]
    cursorArray.push(`${Px.px(x)} ${Px.px(y)}`)
  }
  return cursorArray
}

const getSelectionArray = (visibleSelections: any) => {
  const selectionsArray = []
  for (let i = 0; i < visibleSelections.length; i += 4) {
    const x = visibleSelections[i]
    const y = visibleSelections[i + 1]
    const width = visibleSelections[i + 2]
    const height = visibleSelections[i + 3]
    selectionsArray.push(Px.px(x), Px.px(y), Px.px(width), Px.px(height))
  }
  return selectionsArray
}

export const getVisible = async (editor: any) => {
  const visibleCursors = []
  const visibleSelections = []
  // // TODO binary search

  const {
    charWidth,
    cursorWidth,
    deltaY,
    focused,
    fontFamily,
    fontSize,
    fontWeight,
    isMonospaceFont,
    itemHeight,
    letterSpacing,
    lines,
    maxLineY,
    minLineY,
    rowHeight,
    selections,
    tabSize,
    visibleLineIndices,
    visibleViewLineIndices,
    width,
  } = editor

  if (VisualPosition.isWrapped(editor)) {
    return getWrappedVisible(editor)
  }
  if (editor.rtl && actualSelectionHasBidi(editor)) {
    return getBidiVisible(editor)
  }
  const averageCharWidth = charWidth
  const halfCursorWidth = cursorWidth / 2
  const actualVisibleLineIndices = visibleLineIndices || Array.from({ length: maxLineY - minLineY }, (_, index) => minLineY + index)
  const getVisualRow = (rowIndex: number): number => VisualPosition.getVisualRow(editor, rowIndex)
  const visibleStartVisualRow = itemHeight ? Math.floor(deltaY / itemHeight) : getVisualRow(minLineY)
  const visibleEndVisualRow = visibleStartVisualRow + (visibleViewLineIndices?.length || actualVisibleLineIndices.length)
  const getRelativeRow = (rowIndex: number) => getVisualRow(rowIndex) - visibleStartVisualRow
  const horizontalOffset = -(editor.deltaX ?? 0)
  const lineWidths = new Map<string, number>()
  const textsToMeasure = new Set<string>()
  const textByLine = new Map<string, string>()
  const addLineWidth = (line: string): void => {
    if (!line) {
      return
    }
    const cachedWidth = getCachedLineWidth(editor, line)
    if (cachedWidth !== undefined) {
      lineWidths.set(line, cachedWidth)
      return
    }
    const text = line.replaceAll('\t', () => ' '.repeat(tabSize))
    textByLine.set(line, text)
    textsToMeasure.add(text)
  }
  for (let i = 0; i < selections.length; i += 4) {
    const [selectionStartRow, , selectionEndRow, selectionEndColumn] = GetSelectionPairs.getSelectionPairs(selections, i)
    const selectionStartVisualRow = getVisualRow(selectionStartRow)
    const selectionEndVisualRow = getVisualRow(selectionEndRow)
    if (selectionEndVisualRow < visibleStartVisualRow || selectionStartVisualRow >= visibleEndVisualRow) {
      continue
    }
    if (selectionStartRow !== selectionEndRow && selectionStartVisualRow >= visibleStartVisualRow && selectionStartVisualRow < visibleEndVisualRow) {
      const startLine = lines[selectionStartRow]
      addLineWidth(startLine)
    }
    if (
      selectionEndColumn === lines[selectionEndRow].length &&
      selectionEndVisualRow >= visibleStartVisualRow &&
      selectionEndVisualRow < visibleEndVisualRow
    ) {
      const endLine = lines[selectionEndRow]
      addLineWidth(endLine)
    }
    const selectedVisibleRows = actualVisibleLineIndices.filter((rowIndex: number) => rowIndex > selectionStartRow && rowIndex < selectionEndRow)
    for (const rowIndex of selectedVisibleRows) {
      const line = lines[rowIndex]
      addLineWidth(line)
    }
  }
  const texts = [...textsToMeasure]
  if (texts.length > 0) {
    const widths = await MeasureTextWidth.measureTextWidths(texts, fontWeight, fontSize, fontFamily, letterSpacing, isMonospaceFont, averageCharWidth)
    const widthByText = new Map(texts.map((text, index) => [text, widths[index]]))
    for (const [line, text] of textByLine) {
      lineWidths.set(line, widthByText.get(text)!)
    }
  }
  for (let i = 0; i < selections.length; i += 4) {
    const [selectionStartRow, selectionStartColumn, selectionEndRow, selectionEndColumn, reversed] = GetSelectionPairs.getSelectionPairs(
      selections,
      i,
    )
    const selectionStartVisualRow = getVisualRow(selectionStartRow)
    const selectionEndVisualRow = getVisualRow(selectionEndRow)
    if (selectionEndVisualRow < visibleStartVisualRow || selectionStartVisualRow >= visibleEndVisualRow) {
      continue
    }
    const relativeEndLineRow = getRelativeRow(selectionEndRow)
    const endLineDifference = horizontalOffset
    const endLine = lines[selectionEndRow]
    const endLineEndX = await GetX.getX(
      endLine,
      selectionEndColumn,
      fontWeight,
      fontSize,
      fontFamily,
      isMonospaceFont,
      letterSpacing,
      tabSize,
      halfCursorWidth,
      width,
      averageCharWidth,
      endLineDifference,
      lineWidths.get(endLine) ?? getCachedLineWidth(editor, endLine),
    )
    const endLineY = relativeEndLineRow * rowHeight
    if (isEmpty(selectionStartRow, selectionStartColumn, selectionEndRow, selectionEndColumn) && endLineEndX > 0) {
      visibleCursors.push(endLineEndX, endLineY)
      continue
    }
    const startLineYRelative = getRelativeRow(selectionStartRow)
    const startLineY = startLineYRelative * rowHeight
    const startLineDifference = horizontalOffset
    if (selectionStartRow === selectionEndRow) {
      const startX = await GetX.getX(
        endLine,
        selectionStartColumn,
        fontWeight,
        fontSize,
        fontFamily,
        isMonospaceFont,
        letterSpacing,
        tabSize,
        halfCursorWidth,
        width,
        averageCharWidth,
        startLineDifference,
      )
      if (reversed) {
        visibleCursors.push(startX, endLineY)
      } else if (endLineEndX >= 0) {
        visibleCursors.push(endLineEndX, endLineY)
      }
      const selectionWidth = endLineEndX - startX
      visibleSelections.push(startX, startLineY, selectionWidth, rowHeight)
    } else {
      if (selectionStartVisualRow >= visibleStartVisualRow) {
        const startLine = lines[selectionStartRow]
        const startLineStartX = await GetX.getX(
          startLine,
          selectionStartColumn,
          fontWeight,
          fontSize,
          fontFamily,
          isMonospaceFont,
          letterSpacing,
          tabSize,
          halfCursorWidth,
          width,
          averageCharWidth,
          startLineDifference,
        )
        const startLineEndX = await GetX.getX(
          startLine,
          startLine.length,
          fontWeight,
          fontSize,
          fontFamily,
          isMonospaceFont,
          letterSpacing,
          tabSize,
          halfCursorWidth,
          width,
          averageCharWidth,
          startLineDifference,
          lineWidths.get(startLine) ?? getCachedLineWidth(editor, startLine),
        )
        const startLineStartY = startLineYRelative * rowHeight
        const selectionWidth = startLineEndX - startLineStartX
        if (reversed) {
          visibleCursors.push(startLineStartX, startLineStartY)
        }
        visibleSelections.push(startLineStartX, startLineStartY, selectionWidth, rowHeight)
      }
      const selectedVisibleRows = actualVisibleLineIndices.filter((rowIndex: number) => rowIndex > selectionStartRow && rowIndex < selectionEndRow)
      for (const rowIndex of selectedVisibleRows) {
        const currentLine = lines[rowIndex]
        const relativeLine = getRelativeRow(rowIndex)
        const currentLineY = relativeLine * rowHeight
        const difference = horizontalOffset
        const selectionWidth = await GetX.getX(
          currentLine,
          currentLine.length,
          fontWeight,
          fontSize,
          fontFamily,
          isMonospaceFont,
          letterSpacing,
          tabSize,
          halfCursorWidth,
          width,
          averageCharWidth,
          difference,
          lineWidths.get(currentLine) ?? getCachedLineWidth(editor, currentLine),
        )
        visibleSelections.push(0, currentLineY, selectionWidth, rowHeight)
      }
      if (selectionEndVisualRow < visibleEndVisualRow) {
        const selectionWidth = endLineEndX
        visibleSelections.push(0, endLineY, selectionWidth, rowHeight)
        if (!reversed) {
          visibleCursors.push(selectionWidth, endLineY)
        }
      }
    }
  }
  // TODO maybe use Uint32array or Float64Array?
  return {
    cursorInfos: getCursorArray(visibleCursors, focused),
    selectionInfos: getSelectionArray(visibleSelections),
  }
}

// Every visual row of a wrapped line is measured like a line of its own.
const getWrappedVisible = async (editor: any) => {
  const {
    charWidth,
    cursorWidth,
    focused,
    fontFamily,
    fontSize,
    fontWeight,
    isMonospaceFont,
    letterSpacing,
    rowHeight,
    rtl,
    selections,
    tabSize,
    width,
  } = editor
  const halfCursorWidth = cursorWidth / 2
  const { start: top } = VisualPosition.getVisibleRange(editor)
  const parts = VisualPosition.getVisibleRowParts(editor)
  const getX = (text: string, column: number): Promise<number> =>
    GetX.getX(
      text,
      column,
      fontWeight,
      fontSize,
      fontFamily,
      isMonospaceFont,
      letterSpacing,
      tabSize,
      halfCursorWidth,
      width,
      charWidth,
      0,
      undefined,
      rtl,
    )
  const getRanges = async (text: string, start: number, end: number): Promise<readonly { readonly x: number; readonly width: number }[]> => {
    if (Bidi.isBidi(text, rtl)) {
      const measure = MeasureBidi.createMeasure(fontWeight, fontSize, fontFamily, letterSpacing, tabSize, charWidth)
      const ranges = await Bidi.getSelectionRanges(text, start, end, measure)
      return ranges.map((range) => ({ width: range.width, x: range.x - halfCursorWidth }))
    }
    const [x, endX] = await Promise.all([getX(text, start), getX(text, end)])
    return [{ width: endX - x, x }]
  }
  const cursors: number[] = []
  const rectangles: number[] = []
  for (let i = 0; i < selections.length; i += 4) {
    const activeRow = selections[i + 2]
    const activeColumn = selections[i + 3]
    const cursorPart = VisualPosition.getRowPart(editor, activeRow, activeColumn)
    if (parts.some((part) => part.visualRow === cursorPart.visualRow)) {
      const x = await getX(cursorPart.text, activeColumn - cursorPart.start)
      cursors.push(x, (cursorPart.visualRow - top) * rowHeight)
    }
    const [startRow, startColumn, endRow, endColumn] = GetSelectionPairs.getSelectionPairs(selections, i)
    const selectedParts = parts
      .filter((part) => part.rowIndex >= startRow && part.rowIndex <= endRow)
      .map((part) => ({
        end: (part.rowIndex === endRow ? Math.min(endColumn, part.end) : part.end) - part.start,
        start: part.rowIndex === startRow ? Math.max(startColumn - part.start, 0) : 0,
        text: part.text,
        y: (part.visualRow - top) * rowHeight,
      }))
      .filter(({ end, start }) => start < end)
    const partRectangles = await Promise.all(
      selectedParts.map(async ({ end, start, text, y }) => {
        const ranges = await getRanges(text, start, end)
        return ranges.flatMap((range) => [range.x, y, range.width, rowHeight])
      }),
    )
    rectangles.push(...partRectangles.flat())
  }
  return { cursorInfos: getCursorArray(cursors, focused), selectionInfos: getSelectionArray(rectangles) }
}

const actualSelectionHasBidi = (editor: any): boolean => {
  for (let i = 0; i < editor.selections.length; i += 4) {
    const [startRow, , endRow] = GetSelectionPairs.getSelectionPairs(editor.selections, i)
    for (let row = Math.max(startRow, editor.minLineY); row <= Math.min(endRow, editor.maxLineY - 1); row++) {
      if (Bidi.isBidi(editor.lines[row], true)) {
        return true
      }
    }
  }
  return false
}

const getBidiVisible = async (editor: any) => {
  const {
    charWidth,
    cursorWidth,
    deltaX = 0,
    deltaY,
    focused,
    fontFamily,
    fontSize,
    fontWeight,
    itemHeight,
    letterSpacing,
    lines,
    maxLineY,
    minLineY,
    rowHeight,
    selections,
    tabSize,
  } = editor
  const measure = MeasureBidi.createMeasure(fontWeight, fontSize, fontFamily, letterSpacing, tabSize, charWidth)
  const visibleRows: readonly number[] = editor.visibleLineIndices || Array.from({ length: maxLineY - minLineY }, (_, index) => minLineY + index)
  const visualRow = (row: number) => VisualPosition.getVisualRow(editor, row)
  const top = itemHeight ? Math.floor(deltaY / itemHeight) : visualRow(minLineY)
  const cursors: number[] = []
  const rectangles: number[] = []
  for (let i = 0; i < selections.length; i += 4) {
    const activeRow = selections[i + 2]
    const activeColumn = selections[i + 3]
    if (visibleRows.includes(activeRow)) {
      const line = lines[activeRow]
      const x = Bidi.isBidi(line, true) ? await Bidi.getPosition(line, activeColumn, measure) : await measure(line.slice(0, activeColumn))
      cursors.push(x - deltaX - cursorWidth / 2, (visualRow(activeRow) - top) * rowHeight)
    }
    const [startRow, startColumn, endRow, endColumn] = GetSelectionPairs.getSelectionPairs(selections, i)
    const selectedRows = visibleRows.filter((row) => row >= startRow && row <= endRow)
    for (const row of selectedRows) {
      const line = lines[row]
      const start = row === startRow ? startColumn : 0
      const end = row === endRow ? endColumn : line.length
      const ranges = Bidi.isBidi(line, true)
        ? await Bidi.getSelectionRanges(line, start, end, measure)
        : [{ width: await measure(line.slice(start, end)), x: await measure(line.slice(0, start)) }]
      for (const range of ranges) {
        if (range.width > 0) {
          rectangles.push(range.x - deltaX - cursorWidth / 2, (visualRow(row) - top) * rowHeight, range.width, rowHeight)
        }
      }
    }
  }
  return { cursorInfos: getCursorArray(cursors, focused), selectionInfos: getSelectionArray(rectangles) }
}
