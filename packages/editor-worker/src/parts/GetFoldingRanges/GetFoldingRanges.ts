import type { FoldingRange } from '../EditorFolding/EditorFolding.ts'
import * as ExtensionManagementEditor from '../ExtensionManagementEditor/ExtensionManagementEditor.ts'

const isValidRow = (value: unknown): value is number => {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

const normalizeRanges = (result: unknown, lineCount: number): readonly FoldingRange[] => {
  if (!Array.isArray(result)) {
    return []
  }
  const ranges: FoldingRange[] = []
  for (const item of result) {
    if (!item || typeof item !== 'object') {
      continue
    }
    const { end, start } = item
    if (!isValidRow(start) || !isValidRow(end)) {
      continue
    }
    const clampedEnd = Math.min(end, lineCount - 1)
    if (start < clampedEnd) {
      ranges.push({ end: clampedEnd, start })
    }
  }
  return ranges
}

export const getFoldingRanges = async (editor: any): Promise<readonly FoldingRange[]> => {
  try {
    const result = await ExtensionManagementEditor.execute({
      args: [],
      editor,
      kind: 'folding range',
      method: 'provideFoldingRanges',
      noProviderFoundResult: [],
    })
    return normalizeRanges(result, editor.lines.length)
  } catch {
    // An extension can match the language without registering a folding range provider.
    return []
  }
}
