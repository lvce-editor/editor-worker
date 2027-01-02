import * as InverseChange from '../InverseChange/InverseChange.ts'

const getLinesDelta = (change: any): number => change.inserted.length - change.deleted.length

const moveRows = (change: any, delta: number) => ({
  ...change,
  end: { ...change.end, rowIndex: change.end.rowIndex + delta },
  start: { ...change.start, rowIndex: change.start.rowIndex + delta },
})

/**
Returns the changes that undo the given changes, last change first.

When changes are applied, each one is moved by the lines that the changes before
it have added. Undoing a change must happen at the same row, independent of the
changes that have already been undone. These also move the row, so compensate for both.
*/
export const inverseChanges = (changes: readonly any[]): readonly any[] => {
  let totalDelta = 0
  for (const change of changes) {
    totalDelta += getLinesDelta(change)
  }
  return changes.toReversed().map((change) => {
    const delta = totalDelta - getLinesDelta(change)
    const inverse = InverseChange.inverseChange(change)
    return delta === 0 ? inverse : moveRows(inverse, delta)
  })
}
