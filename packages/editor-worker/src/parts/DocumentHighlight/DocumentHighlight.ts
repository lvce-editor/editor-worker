export type DocumentHighlightKind = 'read' | 'text' | 'write'

export interface DocumentHighlight {
  readonly endColumnIndex: number
  readonly endRowIndex: number
  readonly kind: DocumentHighlightKind
  readonly startColumnIndex: number
  readonly startRowIndex: number
}

export interface DocumentHighlightInfo {
  readonly height: number
  readonly kind: DocumentHighlightKind
  readonly width: number
  readonly x: number
  readonly y: number
}

export const emptyDocumentHighlights: readonly DocumentHighlight[] = []

export const emptyDocumentHighlightInfos: readonly DocumentHighlightInfo[] = []
