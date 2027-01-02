import type { DocumentEdit } from '../DocumentEdit/DocumentEdit.ts'
import * as EditOrigin from '../EditOrigin/EditOrigin.ts'

/**
Returns the changes that turn the old lines into the new lines: one edit that
covers all lines between the common lines at the start and at the end, or no
edit when the text is the same.
*/
export const getReplacementChanges = (oldLines: readonly string[], newLines: readonly string[]): readonly DocumentEdit[] => {
  const minLength = Math.min(oldLines.length, newLines.length)
  let start = 0
  while (start < minLength && oldLines[start] === newLines[start]) {
    start++
  }
  if (start === oldLines.length && start === newLines.length) {
    return []
  }
  let oldEnd = oldLines.length
  let newEnd = newLines.length
  while (oldEnd > start && newEnd > start && oldLines[oldEnd - 1] === newLines[newEnd - 1]) {
    oldEnd--
    newEnd--
  }
  if (oldEnd === start || newEnd === start) {
    // Lines were only added or only removed. Include an unchanged line, so that line breaks are part of the edit.
    if (start > 0) {
      start--
    } else {
      oldEnd++
      newEnd++
    }
  }
  return [
    {
      deleted: oldLines.slice(start, oldEnd),
      end: { columnIndex: oldLines[oldEnd - 1].length, rowIndex: oldEnd - 1 },
      inserted: newLines.slice(start, newEnd),
      origin: EditOrigin.Unknown,
      start: { columnIndex: 0, rowIndex: start },
    },
  ]
}
