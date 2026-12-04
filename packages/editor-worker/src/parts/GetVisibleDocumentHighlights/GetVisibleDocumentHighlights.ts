import type { DocumentHighlight, DocumentHighlightInfo } from '../DocumentHighlight/DocumentHighlight.ts'
import type { EditorState } from '../State/State.ts'
import { emptyDocumentHighlightInfos, emptyDocumentHighlights } from '../DocumentHighlight/DocumentHighlight.ts'
import * as EditorFolding from '../EditorFolding/EditorFolding.ts'
import * as EditorViewRows from '../EditorViewRows/EditorViewRows.ts'
import * as GetX from '../GetX/GetX.ts'

const containsCursor = (highlight: DocumentHighlight, rowIndex: number, columnIndex: number): boolean => {
  const { endColumnIndex, endRowIndex, startColumnIndex, startRowIndex } = highlight
  if (rowIndex < startRowIndex || rowIndex > endRowIndex) {
    return false
  }
  if (rowIndex === startRowIndex && columnIndex < startColumnIndex) {
    return false
  }
  return rowIndex !== endRowIndex || columnIndex <= endColumnIndex
}

const isSingleCursorIn = (highlights: readonly DocumentHighlight[], selections: Uint32Array | undefined): boolean => {
  if (selections?.length !== 4 || selections[0] !== selections[2] || selections[1] !== selections[3]) {
    return false
  }
  return highlights.some((highlight) => containsCursor(highlight, selections[0], selections[1]))
}

/**
Highlights are cleared on edits until the provider refreshes them. Moving the cursor
inside a highlighted range keeps them to avoid flicker while a new request is pending.
*/
export const getRetainedDocumentHighlights = (oldState: EditorState, newState: EditorState): readonly DocumentHighlight[] => {
  const highlights = newState.documentHighlights || emptyDocumentHighlights
  if (highlights.length === 0 || !newState.documentHighlightsEnabled) {
    return emptyDocumentHighlights
  }
  if (highlights !== oldState.documentHighlights) {
    return highlights
  }
  if (oldState.lines !== newState.lines || oldState.uri !== newState.uri) {
    return emptyDocumentHighlights
  }
  if (oldState.selections !== newState.selections && !isSingleCursorIn(highlights, newState.selections)) {
    return emptyDocumentHighlights
  }
  return highlights
}

const getInfo = async (
  editor: EditorState,
  highlight: DocumentHighlight,
  rowIndex: number,
  difference: number,
  y: number,
): Promise<DocumentHighlightInfo | undefined> => {
  const { charWidth, fontFamily, fontSize, fontWeight, isMonospaceFont, letterSpacing, lines, rowHeight, tabSize, width } = editor
  const { endColumnIndex, endRowIndex, kind, startColumnIndex, startRowIndex } = highlight
  const line = lines[rowIndex]
  const start = rowIndex === startRowIndex ? startColumnIndex : 0
  const end = rowIndex === endRowIndex ? endColumnIndex : line.length
  if (end <= start) {
    return undefined
  }
  const getX = (columnIndex: number): Promise<number> =>
    GetX.getX(line, columnIndex, fontWeight, fontSize, fontFamily, isMonospaceFont, letterSpacing, tabSize, 0, width, charWidth, difference)
  const [x, endX] = await Promise.all([getX(start), getX(end)])
  if (endX <= x) {
    return undefined
  }
  return { height: rowHeight, kind, width: endX - x, x, y }
}

export const getVisibleDocumentHighlights = async (editor: EditorState): Promise<readonly DocumentHighlightInfo[]> => {
  const highlights = editor.documentHighlights || emptyDocumentHighlights
  if (highlights.length === 0) {
    return emptyDocumentHighlightInfos
  }
  const { deltaY, differences, foldingRanges, itemHeight, lines, maxLineY, minLineY, rowHeight, viewLineIndices, visibleLineIndices } = editor
  const actualVisibleLineIndices = visibleLineIndices || Array.from({ length: Math.max(0, maxLineY - minLineY) }, (_, index) => minLineY + index)
  if (actualVisibleLineIndices.length === 0) {
    return emptyDocumentHighlightInfos
  }
  const visibleIndexByRow = new Map<number, number>()
  for (const [index, rowIndex] of actualVisibleLineIndices.entries()) {
    visibleIndexByRow.set(rowIndex, index)
  }
  const firstVisibleRow = actualVisibleLineIndices[0]
  const lastVisibleRow = actualVisibleLineIndices.at(-1)!
  const getVisualRow = (rowIndex: number): number =>
    viewLineIndices
      ? EditorViewRows.getVisualRowForDocumentRow(rowIndex, viewLineIndices)
      : EditorFolding.getVisualRowForDocumentRow(rowIndex, foldingRanges)
  const startVisualRow = itemHeight ? Math.floor(deltaY / itemHeight) : getVisualRow(minLineY)
  const pending: Promise<DocumentHighlightInfo | undefined>[] = []
  for (const highlight of highlights) {
    const from = Math.max(highlight.startRowIndex, firstVisibleRow)
    const to = Math.min(highlight.endRowIndex, lastVisibleRow, lines.length - 1)
    for (let rowIndex = from; rowIndex <= to; rowIndex++) {
      const visibleIndex = visibleIndexByRow.get(rowIndex)
      if (visibleIndex === undefined) {
        continue
      }
      const y = (getVisualRow(rowIndex) - startVisualRow) * rowHeight
      pending.push(getInfo(editor, highlight, rowIndex, differences?.[visibleIndex] ?? 0, y))
    }
  }
  const infos = await Promise.all(pending)
  return infos.filter((info): info is DocumentHighlightInfo => info !== undefined)
}
