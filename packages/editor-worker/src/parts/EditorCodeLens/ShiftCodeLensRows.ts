import type { CodeLensRows } from './EditorCodeLens.ts'

// Moves code lens rows across a text edit, so that a lens that is still shown
// stays above its line until the providers are queried again. Rows before the
// first changed line keep their index, rows after the last changed line move by
// the change in line count. Rows inside the changed region are dropped when the
// line count changes, because their line content is no longer known.
export const shiftCodeLensRows = (oldLines: readonly string[], newLines: readonly string[], rows: CodeLensRows): CodeLensRows => {
  const oldLength = oldLines.length
  const newLength = newLines.length
  const delta = newLength - oldLength
  if (delta === 0) {
    return rows
  }
  const minLength = Math.min(oldLength, newLength)
  let prefix = 0
  while (prefix < minLength && oldLines[prefix] === newLines[prefix]) {
    prefix++
  }
  let suffix = 0
  while (suffix < minLength - prefix && oldLines[oldLength - 1 - suffix] === newLines[newLength - 1 - suffix]) {
    suffix++
  }
  const oldChangedEnd = oldLength - suffix
  const shifted: Record<number, CodeLensRows[number]> = {}
  for (const key of Object.keys(rows)) {
    const rowIndex = Number(key)
    let target: number
    if (rowIndex < prefix) {
      target = rowIndex
    } else if (rowIndex >= oldChangedEnd) {
      target = rowIndex + delta
    } else {
      continue
    }
    if (target >= 0 && target < newLength) {
      shifted[target] = rows[rowIndex]
    }
  }
  return shifted
}
