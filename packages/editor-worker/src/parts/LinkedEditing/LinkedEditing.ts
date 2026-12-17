import * as EditorSelection from '../Editor/EditorSelection.ts'
import * as EditOrigin from '../EditOrigin/EditOrigin.ts'
import * as GetSelectionPairs from '../GetSelectionPairs/GetSelectionPairs.ts'

export interface LinkedEditingRange {
  readonly endColumnIndex: number
  readonly rowIndex: number
  readonly startColumnIndex: number
}

export interface LinkedEditingState {
  /**
  The ranges are only valid for exactly these lines.
  */
  readonly lines: readonly string[]
  readonly ranges: readonly LinkedEditingRange[]
  readonly wordPattern: RegExp
}

interface LinkedEdit {
  readonly canCoalesceTyping: boolean
  readonly changes: readonly any[]
  readonly ranges: readonly LinkedEditingRange[]
  readonly selections: Uint32Array
}

// Used when a provider returns no word pattern: anything except whitespace and separators.
const defaultWordPattern = /[^`~!@#$%^&*()\-=+[{\]}\\|;:'",.<>/?\s]+/

const mirroredOrigins = new Set<string>([
  EditOrigin.CompositionUpdate,
  EditOrigin.ContentEditableInput,
  EditOrigin.DeleteHorizontalRight,
  EditOrigin.DeleteLeft,
  EditOrigin.EditorCut,
  EditOrigin.EditorPasteText,
  EditOrigin.EditorSnippet,
  EditOrigin.EditorType,
  EditOrigin.EditorTypeWithAutoClosing,
])

export const parseWordPattern = (wordPattern: unknown): RegExp => {
  if (typeof wordPattern === 'string' && wordPattern) {
    try {
      return new RegExp(wordPattern)
    } catch {
      // fall back to the default word pattern
    }
  }
  return defaultWordPattern
}

const matchesWordPattern = (value: string, wordPattern: RegExp): boolean => {
  const match = value.match(wordPattern)
  return (match ? match[0].length : 0) === value.length
}

const compareRanges = (a: LinkedEditingRange, b: LinkedEditingRange): number => a.rowIndex - b.rowIndex || a.startColumnIndex - b.startColumnIndex

/**
Converts provider ranges (document offsets) to sorted single line ranges. Returns undefined
when the ranges are invalid or don't contain the given offset.
*/
export const toLinkedEditingRanges = (lines: readonly string[], ranges: unknown, offset: number): readonly LinkedEditingRange[] | undefined => {
  if (!Array.isArray(ranges) || ranges.length === 0 || lines.length === 0) {
    return undefined
  }
  const lineOffsets: number[] = []
  let lineOffset = 0
  for (const line of lines) {
    lineOffsets.push(lineOffset)
    lineOffset += line.length + 1
  }
  const result: LinkedEditingRange[] = []
  let containsOffset = false
  for (const range of ranges) {
    const startOffset = range?.startOffset
    const endOffset = range?.endOffset
    if (!Number.isSafeInteger(startOffset) || !Number.isSafeInteger(endOffset) || startOffset < 0 || endOffset < startOffset) {
      return undefined
    }
    let rowIndex = lineOffsets.length - 1
    while (rowIndex > 0 && lineOffsets[rowIndex] > startOffset) {
      rowIndex--
    }
    const startColumnIndex = startOffset - lineOffsets[rowIndex]
    const endColumnIndex = endOffset - lineOffsets[rowIndex]
    if (endColumnIndex > lines[rowIndex].length) {
      return undefined
    }
    if (startOffset <= offset && offset <= endOffset) {
      containsOffset = true
    }
    result.push({ endColumnIndex, rowIndex, startColumnIndex })
  }
  const sortedResult = result.toSorted(compareRanges)
  for (let i = 1; i < sortedResult.length; i++) {
    const previous = sortedResult[i - 1]
    const current = sortedResult[i]
    if (previous.rowIndex === current.rowIndex && previous.endColumnIndex > current.startColumnIndex) {
      return undefined
    }
  }
  return containsOffset ? sortedResult : undefined
}

const findRangeIndex = (ranges: readonly LinkedEditingRange[], rowIndex: number, startColumnIndex: number, endColumnIndex: number): number => {
  return ranges.findIndex(
    (range) => range.rowIndex === rowIndex && range.startColumnIndex <= startColumnIndex && endColumnIndex <= range.endColumnIndex,
  )
}

const getActiveLinkedEditing = (editor: any): LinkedEditingState | undefined => {
  const { lines, linkedEditing, selections } = editor
  if (!selections || !linkedEditing || !editor.linkedEditingEnabled || selections.length !== 4 || linkedEditing.lines !== lines) {
    return undefined
  }
  return linkedEditing
}

/**
Returns the linked ranges when they are still current and the single cursor (or selection) is inside one of them.
*/
export const getActiveRanges = (editor: any): readonly LinkedEditingRange[] | undefined => {
  const linkedEditing = getActiveLinkedEditing(editor)
  if (!linkedEditing) {
    return undefined
  }
  const [startRowIndex, startColumnIndex, endRowIndex, endColumnIndex] = GetSelectionPairs.getSelectionPairs(editor.selections, 0)
  if (startRowIndex !== endRowIndex || findRangeIndex(linkedEditing.ranges, startRowIndex, startColumnIndex, endColumnIndex) === -1) {
    return undefined
  }
  return linkedEditing.ranges
}

const isTypingChange = (change: any): boolean =>
  change.origin === EditOrigin.EditorType && change.deleted.length === 1 && change.deleted[0] === '' && change.inserted[0].length > 0

/**
Applies a single line edit inside one linked range to all other linked ranges.
Returns undefined when the edit can't be mirrored, which ends linked editing.
*/
export const getLinkedEdit = (editor: any, changes: readonly any[], selectionChanges?: Uint32Array): LinkedEdit | undefined => {
  const linkedEditing = getActiveLinkedEditing(editor)
  if (!linkedEditing || changes.length !== 1) {
    return undefined
  }
  const change = changes[0]
  const { deleted, end, inserted, origin, start } = change
  if (!mirroredOrigins.has(origin) || start.rowIndex !== end.rowIndex || inserted.length !== 1 || deleted.length > 1) {
    return undefined
  }
  const { lines } = editor
  const { ranges, wordPattern } = linkedEditing
  const { rowIndex } = start
  const primaryIndex = findRangeIndex(ranges, rowIndex, start.columnIndex, end.columnIndex)
  if (primaryIndex === -1) {
    return undefined
  }
  const primary = ranges[primaryIndex]
  const line = lines[rowIndex]
  const text: string = inserted[0]
  const delta = text.length - (end.columnIndex - start.columnIndex)
  const newValue = line.slice(primary.startColumnIndex, start.columnIndex) + text + line.slice(end.columnIndex, primary.endColumnIndex)
  if (!matchesWordPattern(newValue, wordPattern)) {
    return undefined
  }
  const oldValue = line.slice(primary.startColumnIndex, primary.endColumnIndex)
  const relativeStart = start.columnIndex - primary.startColumnIndex
  const relativeEnd = end.columnIndex - primary.startColumnIndex
  const newChanges: any[] = []
  const newRanges: LinkedEditingRange[] = []
  const rowShifts = new Map<number, number>()
  let mirroredBeforePrimary = 0
  // Ranges are sorted, so every edit is relative to the text after the previous edits on the same row.
  for (const [index, range] of ranges.entries()) {
    const rangeLine = lines[range.rowIndex]
    if (index !== primaryIndex && rangeLine.slice(range.startColumnIndex, range.endColumnIndex) !== oldValue) {
      return undefined
    }
    const shift = rowShifts.get(range.rowIndex) ?? 0
    const editStart = range.startColumnIndex + relativeStart
    const editEnd = range.startColumnIndex + relativeEnd
    newChanges.push({
      ...change,
      deleted: index === primaryIndex ? deleted : [rangeLine.slice(editStart, editEnd)],
      end: { columnIndex: editEnd + shift, rowIndex: range.rowIndex },
      start: { columnIndex: editStart + shift, rowIndex: range.rowIndex },
    })
    newRanges.push({
      endColumnIndex: range.endColumnIndex + shift + delta,
      rowIndex: range.rowIndex,
      startColumnIndex: range.startColumnIndex + shift,
    })
    rowShifts.set(range.rowIndex, shift + delta)
    if (index < primaryIndex && range.rowIndex === rowIndex) {
      mirroredBeforePrimary++
    }
  }
  const baseSelections = selectionChanges || EditorSelection.applyEdit(editor, changes)
  const selections = new Uint32Array(baseSelections)
  for (let i = 0; i < selections.length; i += 2) {
    if (selections[i] === rowIndex) {
      selections[i + 1] += mirroredBeforePrimary * delta
    }
  }
  return {
    canCoalesceTyping: newChanges.every(isTypingChange),
    changes: newChanges,
    ranges: newRanges,
    selections,
  }
}

/**
Merges consecutive linked typing edits into one undo step, like single cursor typing.
*/
export const mergeTypingGroups = (previous: readonly any[] | undefined, changes: readonly any[]): readonly any[] | undefined => {
  if (!previous || previous.length !== changes.length || previous.length < 2) {
    return undefined
  }
  const merged: any[] = []
  const rowShifts = new Map<number, number>()
  for (const [index, change] of changes.entries()) {
    const old = previous[index]
    if (
      !isTypingChange(change) ||
      old.origin !== EditOrigin.EditorType ||
      old.inserted.length !== 1 ||
      old.start.rowIndex !== old.end.rowIndex ||
      old.start.rowIndex !== change.start.rowIndex
    ) {
      return undefined
    }
    const shift = rowShifts.get(change.start.rowIndex) ?? 0
    if (change.start.columnIndex !== old.start.columnIndex + old.inserted[0].length + shift) {
      return undefined
    }
    merged.push({
      ...old,
      end: { ...old.end, columnIndex: old.end.columnIndex + shift },
      inserted: [old.inserted[0] + change.inserted[0]],
      start: { ...old.start, columnIndex: old.start.columnIndex + shift },
    })
    rowShifts.set(change.start.rowIndex, shift + change.inserted[0].length)
  }
  return merged
}
