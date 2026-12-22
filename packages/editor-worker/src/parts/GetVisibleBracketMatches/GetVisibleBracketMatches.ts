import type { BracketMatchInfo } from '../BracketMatchInfo/BracketMatchInfo.ts'
import type { BracketPosition } from '../BracketMatching/BracketMatching.ts'
import type { EditorState } from '../State/State.ts'
import * as BracketMatching from '../BracketMatching/BracketMatching.ts'
import * as GetX from '../GetX/GetX.ts'
import * as VisualPosition from '../VisualPosition/VisualPosition.ts'

const getPositionKey = (position: BracketPosition): string => `${position.rowIndex}:${position.columnIndex}`

interface BracketMatchCacheEntry {
  readonly positions: readonly BracketPosition[]
  readonly selections: Uint32Array
}

const bracketMatchCache = new WeakMap<readonly string[], BracketMatchCacheEntry>()

const selectionsEqual = (left: Uint32Array, right: Uint32Array): boolean => {
  if (left.length !== right.length) {
    return false
  }
  for (let i = 0; i < left.length; i++) {
    if (left[i] !== right[i]) {
      return false
    }
  }
  return true
}

const findBracketMatchPositions = (lines: readonly string[], selections: Uint32Array): readonly BracketPosition[] => {
  const cached = bracketMatchCache.get(lines)
  if (cached && selectionsEqual(cached.selections, selections)) {
    return cached.positions
  }
  const positions = new Map<string, BracketPosition>()
  for (let i = 0; i < selections.length; i += 4) {
    const startRowIndex = selections[i]
    const startColumnIndex = selections[i + 1]
    const endRowIndex = selections[i + 2]
    const endColumnIndex = selections[i + 3]
    if (startRowIndex !== endRowIndex || startColumnIndex !== endColumnIndex) {
      continue
    }
    const pair = BracketMatching.findMatchingBracket(lines, endRowIndex, endColumnIndex)
    if (!pair) {
      continue
    }
    positions.set(getPositionKey(pair.source), pair.source)
    positions.set(getPositionKey(pair.match), pair.match)
  }
  const entry = {
    positions: positions.values().toArray(),
    selections: new Uint32Array(selections),
  }
  bracketMatchCache.set(lines, entry)
  return entry.positions
}

const getInfo = async (
  editor: EditorState,
  position: BracketPosition,
  visibleLineIndices: readonly number[],
  startVisualRow: number,
): Promise<BracketMatchInfo | undefined> => {
  if (!visibleLineIndices.includes(position.rowIndex)) {
    return undefined
  }
  const { charWidth, differences, fontFamily, fontSize, fontWeight, isMonospaceFont, letterSpacing, rowHeight, tabSize, width } = editor
  const { start, text, visualRow } = VisualPosition.getRowPart(editor, position.rowIndex, position.columnIndex)
  const relativeRow = visualRow - startVisualRow
  const columnIndex = position.columnIndex - start
  const difference = differences[visibleLineIndices.indexOf(position.rowIndex)] ?? 0
  const x = await GetX.getX(
    text,
    columnIndex,
    fontWeight,
    fontSize,
    fontFamily,
    isMonospaceFont,
    letterSpacing,
    tabSize,
    0,
    width,
    charWidth,
    difference,
  )
  const endX = await GetX.getX(
    text,
    columnIndex + 1,
    fontWeight,
    fontSize,
    fontFamily,
    isMonospaceFont,
    letterSpacing,
    tabSize,
    0,
    width,
    charWidth,
    difference,
  )
  return {
    height: rowHeight,
    width: Math.max(1, endX - x),
    x,
    y: relativeRow * rowHeight,
  }
}

export const getVisibleBracketMatches = async (editor: EditorState): Promise<readonly BracketMatchInfo[]> => {
  const { deltaY, itemHeight, lines, maxLineY, minLineY, selections, visibleLineIndices } = editor
  const actualVisibleLineIndices = visibleLineIndices || Array.from({ length: maxLineY - minLineY }, (_, index) => minLineY + index)
  const startVisualRow = itemHeight ? Math.floor(deltaY / itemHeight) : VisualPosition.getVisualRow(editor, minLineY)
  const positions = findBracketMatchPositions(lines, selections)
  const infos = await Promise.all(positions.map((position) => getInfo(editor, position, actualVisibleLineIndices, startVisualRow)))
  return infos.filter((info): info is BracketMatchInfo => info !== undefined)
}

export const getBracketMatchPositions = findBracketMatchPositions
