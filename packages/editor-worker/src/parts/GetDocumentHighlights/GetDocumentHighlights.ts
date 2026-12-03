import type { DocumentHighlight, DocumentHighlightKind } from '../DocumentHighlight/DocumentHighlight.ts'
import type { EditorState } from '../State/State.ts'
import { emptyDocumentHighlights } from '../DocumentHighlight/DocumentHighlight.ts'
import * as ExtensionManagementEditor from '../ExtensionManagementEditor/ExtensionManagementEditor.ts'

interface ProviderDocumentHighlight {
  readonly endOffset: number
  readonly kind?: unknown
  readonly startOffset: number
}

// Highlights are decorations for the visible viewport; ignore runaway provider results.
const maxDocumentHighlights = 10_000

const getTextLength = (lines: readonly string[]): number => {
  let length = Math.max(0, lines.length - 1)
  for (const line of lines) {
    length += line.length
  }
  return length
}

const isValid = (value: unknown, textLength: number): value is ProviderDocumentHighlight => {
  if (!value || typeof value !== 'object') {
    return false
  }
  const { endOffset, startOffset } = value as ProviderDocumentHighlight
  return (
    Number.isSafeInteger(startOffset) && Number.isSafeInteger(endOffset) && startOffset >= 0 && startOffset < endOffset && endOffset <= textLength
  )
}

const getKind = (kind: unknown): DocumentHighlightKind => (kind === 'read' || kind === 'write' ? kind : 'text')

export const toDocumentHighlights = (lines: readonly string[], result: unknown): readonly DocumentHighlight[] => {
  if (!Array.isArray(result) || result.length === 0) {
    return emptyDocumentHighlights
  }
  const textLength = getTextLength(lines)
  const valid = result.filter((item) => isValid(item, textLength)).slice(0, maxDocumentHighlights)
  if (valid.length === 0) {
    return emptyDocumentHighlights
  }
  const offsets = [...new Set(valid.flatMap(({ endOffset, startOffset }) => [startOffset, endOffset]))].toSorted((a, b) => a - b)
  const positions = new Map<number, { readonly columnIndex: number; readonly rowIndex: number }>()
  let rowIndex = 0
  let lineStart = 0
  for (const offset of offsets) {
    while (rowIndex < lines.length - 1 && offset > lineStart + lines[rowIndex].length) {
      lineStart += lines[rowIndex].length + 1
      rowIndex++
    }
    positions.set(offset, { columnIndex: offset - lineStart, rowIndex })
  }
  return valid.map(({ endOffset, kind, startOffset }) => {
    const start = positions.get(startOffset)!
    const end = positions.get(endOffset)!
    return {
      endColumnIndex: end.columnIndex,
      endRowIndex: end.rowIndex,
      kind: getKind(kind),
      startColumnIndex: start.columnIndex,
      startRowIndex: start.rowIndex,
    }
  })
}

export const getDocumentHighlights = async (editor: EditorState, offset: number): Promise<readonly DocumentHighlight[]> => {
  try {
    const result = await ExtensionManagementEditor.execute({
      args: [offset],
      editor,
      kind: 'document highlight',
      method: 'provideDocumentHighlights',
      noProviderFoundResult: emptyDocumentHighlights,
    })
    return toDocumentHighlights(editor.lines, result)
  } catch {
    // Matching extensions may not register a document highlight provider.
    return emptyDocumentHighlights
  }
}
