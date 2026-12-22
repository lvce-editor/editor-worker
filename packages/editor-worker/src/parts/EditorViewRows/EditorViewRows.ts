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

// Continuation rows of a wrapped line repeat its row index.
export const addContinuationRows = (
  viewLineIndices: readonly number[],
  wrapBreaks: Readonly<Record<number, readonly number[]>>,
): readonly number[] => {
  const result: number[] = []
  for (const viewRow of viewLineIndices) {
    result.push(viewRow)
    const continuationCount = wrapBreaks[viewRow]?.length ?? 0
    for (let i = 0; i < continuationCount; i++) {
      result.push(viewRow)
    }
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

// The number of rows of the line at the visual row that are above the visual row.
export const getPartIndex = (viewLineIndices: readonly number[], visualRow: number): number => {
  let firstRow = visualRow
  while (firstRow > 0 && viewLineIndices[firstRow] >= 0 && viewLineIndices[firstRow - 1] === viewLineIndices[firstRow]) {
    firstRow--
  }
  return visualRow - firstRow
}

export const getVisibleLineIndices = (visibleViewLineIndices: readonly number[]): readonly number[] => {
  return visibleViewLineIndices.filter((viewRow, index) => viewRow >= 0 && viewRow !== visibleViewLineIndices[index - 1])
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
