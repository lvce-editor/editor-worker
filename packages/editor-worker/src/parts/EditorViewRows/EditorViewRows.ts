import type { MergeConflict } from '../MergeConflict/MergeConflict.ts'

export const toMergeConflictActionsRow = (rowIndex: number): number => ~rowIndex

// Merge conflict rows use the signed 32-bit range. Reserve a separate range for code lenses.
const firstCodeLensRow = -0x1_00_00_00_00

export const isCodeLensRow = (viewRow: number): boolean => viewRow <= firstCodeLensRow

export const getCodeLensRowIndex = (viewRow: number): number => firstCodeLensRow - viewRow

export const isMergeConflictActionsRow = (viewRow: number): boolean => viewRow < 0 && !isCodeLensRow(viewRow)

export const getMergeConflictRowIndex = (viewRow: number): number => ~viewRow

export const getViewLineIndices = (
  lineCount: number,
  isRowHidden: (rowIndex: number) => boolean,
  mergeConflicts: readonly MergeConflict[],
  codeLensRows?: Readonly<Record<number, unknown>>,
): readonly number[] => {
  const conflictStartRows = new Set(mergeConflicts.map((conflict) => conflict.startRowIndex))
  const result: number[] = []
  for (let rowIndex = 0; rowIndex < lineCount; rowIndex++) {
    if (isRowHidden(rowIndex)) {
      continue
    }
    if (conflictStartRows.has(rowIndex)) {
      result.push(toMergeConflictActionsRow(rowIndex))
    }
    if (codeLensRows?.[rowIndex]) {
      result.push(firstCodeLensRow - rowIndex)
    }
    result.push(rowIndex)
  }
  return result
}

export const getVisibleViewLineIndices = (
  viewLineIndices: readonly number[],
  startVisualRow: number,
  numberOfVisibleLines: number,
): readonly number[] => {
  return viewLineIndices.slice(startVisualRow, startVisualRow + numberOfVisibleLines)
}

export const getVisibleLineIndices = (visibleViewLineIndices: readonly number[]): readonly number[] => {
  return visibleViewLineIndices.filter((viewRow) => viewRow >= 0)
}

export const getVisualRowForDocumentRow = (rowIndex: number, viewLineIndices: readonly number[]): number => {
  const visualRow = viewLineIndices.indexOf(rowIndex)
  return visualRow === -1 ? rowIndex : visualRow
}

export const getDocumentRowForVisualRow = (visualRow: number, viewLineIndices: readonly number[]): number => {
  if (visualRow < 0 || visualRow >= viewLineIndices.length) {
    return visualRow
  }
  const viewRow = viewLineIndices[visualRow]
  if (isCodeLensRow(viewRow)) {
    return getCodeLensRowIndex(viewRow)
  }
  return isMergeConflictActionsRow(viewRow) ? getMergeConflictRowIndex(viewRow) : viewRow
}
