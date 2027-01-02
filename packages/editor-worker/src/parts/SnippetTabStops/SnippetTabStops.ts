import * as EditOrigin from '../EditOrigin/EditOrigin.ts'
import * as GetSelectionPairs from '../GetSelectionPairs/GetSelectionPairs.ts'
import * as TextDocument from '../TextDocument/TextDocument.ts'

export interface SnippetTabStopRange {
  readonly endOffset: number
  readonly startOffset: number
}

export interface SnippetTabStops {
  readonly active: SnippetTabStopRange
  // The document that the offsets refer to. The tab stops are outdated when the editor has other lines.
  readonly lines: readonly string[]
  // The stops after the active one, in the order in which they are visited.
  readonly remaining: readonly SnippetTabStopRange[]
}

const typingOrigins = new Set<string>([EditOrigin.DeleteLeft, EditOrigin.EditorType, EditOrigin.EditorTypeWithAutoClosing])

export const create = (lines: readonly string[], ranges: readonly SnippetTabStopRange[]): SnippetTabStops | undefined => {
  if (ranges.length < 2) {
    return undefined
  }
  const [active, ...remaining] = ranges
  return { active, lines, remaining }
}

const getCurrent = (editor: any): SnippetTabStops | undefined => {
  const { lines, snippetTabStops } = editor
  return snippetTabStops?.lines === lines ? snippetTabStops : undefined
}

const isInside = (range: SnippetTabStopRange, startOffset: number, endOffset: number): boolean => {
  return startOffset >= range.startOffset && endOffset <= range.endOffset
}

const shift = (range: SnippetTabStopRange, delta: number): SnippetTabStopRange => ({
  endOffset: range.endOffset + delta,
  startOffset: range.startOffset + delta,
})

/**
Typing inside of the active stop resizes it and moves the stops behind it.
Any other edit ends the snippet.
*/
export const updateAfterEdit = (editor: any, changes: readonly any[], newLines: readonly string[]): SnippetTabStops | undefined => {
  const current = getCurrent(editor)
  if (!current) {
    return undefined
  }
  const { active, remaining } = current
  let delta = 0
  for (const { end, inserted, origin, start } of changes) {
    const startOffset = TextDocument.offsetAt(editor, start.rowIndex, start.columnIndex)
    const endOffset = TextDocument.offsetAt(editor, end.rowIndex, end.columnIndex)
    if (!typingOrigins.has(origin) || !isInside(active, startOffset, endOffset)) {
      return undefined
    }
    delta += inserted.join('\n').length - (endOffset - startOffset)
  }
  return {
    active: { endOffset: active.endOffset + delta, startOffset: active.startOffset },
    lines: newLines,
    remaining: remaining.map((range) => (range.startOffset >= active.endOffset ? shift(range, delta) : range)),
  }
}

export const getNext = (editor: any): { readonly selections: Uint32Array; readonly snippetTabStops: SnippetTabStops | undefined } | undefined => {
  const current = getCurrent(editor)
  const { lines, selections } = editor
  if (!current || selections.length !== 4) {
    return undefined
  }
  const [startRow, startColumn, endRow, endColumn] = GetSelectionPairs.getSelectionPairs(selections, 0)
  const startOffset = TextDocument.offsetAt(editor, startRow, startColumn)
  const endOffset = TextDocument.offsetAt(editor, endRow, endColumn)
  if (!isInside(current.active, startOffset, endOffset)) {
    return undefined
  }
  const [next] = current.remaining
  const start = TextDocument.positionAt(editor, next.startOffset)
  const end = TextDocument.positionAt(editor, next.endOffset)
  return {
    selections: new Uint32Array([start.rowIndex, start.columnIndex, end.rowIndex, end.columnIndex]),
    snippetTabStops: create(lines, current.remaining),
  }
}
