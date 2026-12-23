import type { DocumentHighlight, DocumentHighlightInfo } from '../DocumentHighlight/DocumentHighlight.ts'
import type { EditorState } from '../State/State.ts'
import { emptyDocumentHighlightInfos, emptyDocumentHighlights } from '../DocumentHighlight/DocumentHighlight.ts'
import * as GetX from '../GetX/GetX.ts'
import * as VisualPosition from '../VisualPosition/VisualPosition.ts'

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
  kind: DocumentHighlight['kind'],
  part: VisualPosition.RangePart,
  difference: number,
  startVisualRow: number,
): Promise<DocumentHighlightInfo | undefined> => {
  const { charWidth, fontFamily, fontSize, fontWeight, isMonospaceFont, letterSpacing, rowHeight, tabSize, width } = editor
  const { endColumn, startColumn, text, visualRow } = part
  const getX = (columnIndex: number): Promise<number> =>
    GetX.getX(text, columnIndex, fontWeight, fontSize, fontFamily, isMonospaceFont, letterSpacing, tabSize, 0, width, charWidth, difference)
  const [x, endX] = await Promise.all([getX(startColumn), getX(endColumn)])
  if (endX <= x) {
    return undefined
  }
  return { height: rowHeight, kind, width: endX - x, x, y: (visualRow - startVisualRow) * rowHeight }
}

export const getVisibleDocumentHighlights = async (editor: EditorState): Promise<readonly DocumentHighlightInfo[]> => {
  const highlights = editor.documentHighlights || emptyDocumentHighlights
  if (highlights.length === 0) {
    return emptyDocumentHighlightInfos
  }
  const { deltaY, differences, itemHeight, lines, maxLineY, minLineY, visibleLineIndices } = editor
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
  const startVisualRow = itemHeight ? Math.floor(deltaY / itemHeight) : VisualPosition.getVisualRow(editor, minLineY)
  const pending: Promise<DocumentHighlightInfo | undefined>[] = []
  for (const highlight of highlights) {
    const from = Math.max(highlight.startRowIndex, firstVisibleRow)
    const to = Math.min(highlight.endRowIndex, lastVisibleRow, lines.length - 1)
    for (let rowIndex = from; rowIndex <= to; rowIndex++) {
      const visibleIndex = visibleIndexByRow.get(rowIndex)
      if (visibleIndex === undefined) {
        continue
      }
      const start = rowIndex === highlight.startRowIndex ? highlight.startColumnIndex : 0
      const end = rowIndex === highlight.endRowIndex ? highlight.endColumnIndex : lines[rowIndex].length
      if (end <= start) {
        continue
      }
      const parts = VisualPosition.getRangeParts(editor, rowIndex, start, end)
      for (const part of parts) {
        pending.push(getInfo(editor, highlight.kind, part, differences?.[visibleIndex] ?? 0, startVisualRow))
      }
    }
  }
  const infos = await Promise.all(pending)
  return infos.filter((info): info is DocumentHighlightInfo => info !== undefined)
}
