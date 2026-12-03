import type { DocumentLink } from '../DocumentLink/DocumentLink.ts'
import * as ExtensionManagementEditor from '../ExtensionManagementEditor/ExtensionManagementEditor.ts'

interface ProviderDocumentLink {
  readonly endOffset: number
  readonly startOffset: number
  readonly target: string
  readonly tooltip?: string
}

const isValidLink = (link: any, textLength: number): link is ProviderDocumentLink =>
  Boolean(link) &&
  Number.isSafeInteger(link.startOffset) &&
  Number.isSafeInteger(link.endOffset) &&
  link.startOffset >= 0 &&
  link.startOffset < link.endOffset &&
  link.endOffset <= textLength &&
  typeof link.target === 'string' &&
  link.target.length > 0

/**
 * Converts provider offsets (end exclusive) into row/column ranges in one pass over the lines.
 */
export const toDocumentLinks = (lines: readonly string[], result: unknown): readonly DocumentLink[] => {
  if (!Array.isArray(result) || result.length === 0) {
    return []
  }
  let textLength = 0
  for (const line of lines) {
    textLength += line.length + 1
  }
  textLength = Math.max(textLength - 1, 0)
  const links = result.filter((link) => isValidLink(link, textLength)).toSorted((a, b) => a.startOffset - b.startOffset)
  const documentLinks: DocumentLink[] = []
  let rowIndex = 0
  let lineStart = 0
  const positionAt = (offset: number): { columnIndex: number; rowIndex: number } => {
    while (rowIndex < lines.length - 1 && offset > lineStart + lines[rowIndex].length) {
      lineStart += lines[rowIndex].length + 1
      rowIndex++
    }
    return { columnIndex: offset - lineStart, rowIndex }
  }
  for (const link of links) {
    // Ends are not monotonic, so convert them with a separate cursor copy.
    const start = positionAt(link.startOffset)
    const savedRowIndex = rowIndex
    const savedLineStart = lineStart
    const end = positionAt(link.endOffset)
    rowIndex = savedRowIndex
    lineStart = savedLineStart
    documentLinks.push({
      columnIndex: start.columnIndex,
      endColumnIndex: end.columnIndex,
      endRowIndex: end.rowIndex,
      rowIndex: start.rowIndex,
      target: link.target,
      ...(typeof link.tooltip === 'string' && { tooltip: link.tooltip }),
    })
  }
  return documentLinks
}

export const getDocumentLinks = async (editor: any): Promise<readonly DocumentLink[]> => {
  try {
    const result = await ExtensionManagementEditor.execute({
      args: [],
      editor,
      kind: 'document link',
      method: 'provideDocumentLinks',
      noProviderFoundResult: [],
    })
    return toDocumentLinks(editor.lines, result)
  } catch {
    // Extensions activated for the language may not provide document links.
    return []
  }
}
