import type { FoldingRange } from '../EditorFolding/EditorFolding.ts'
import * as EditorFolding from '../EditorFolding/EditorFolding.ts'
import * as EditorSelection from '../EditorSelection/EditorSelection.ts'
import * as GetFoldingRanges from '../GetFoldingRanges/GetFoldingRanges.ts'

export const getAvailableRanges = async (editor: any): Promise<readonly FoldingRange[]> => {
  const providerRanges = await GetFoldingRanges.getFoldingRanges(editor)
  if (providerRanges.length > 0) {
    return providerRanges
  }
  return EditorFolding.findRanges(editor.lines)
}

const getContainingRange = (ranges: readonly FoldingRange[], startRow: number, endRow: number): FoldingRange | undefined => {
  for (const range of ranges) {
    if (startRow >= range.start && endRow <= range.end) {
      return range
    }
  }
  return undefined
}

export const applyFoldingRanges = (editor: any, foldingRanges: readonly FoldingRange[]) => {
  const { lines, selections } = editor
  const newSelections = EditorSelection.map(
    selections,
    (result: Uint32Array, index: number, startRow: number, startColumn: number, endRow: number, endColumn: number) => {
      const range = getContainingRange(foldingRanges, startRow, endRow)
      if (range) {
        EditorSelection.moveRangeToPosition(result, index, range.start, Math.min(endColumn, lines[range.start].length))
        return
      }
      result[index] = startRow
      result[index + 1] = startColumn
      result[index + 2] = endRow
      result[index + 3] = endColumn
    },
  )
  return EditorFolding.updateLayout(
    {
      ...editor,
      selections: newSelections,
    },
    foldingRanges,
  )
}
