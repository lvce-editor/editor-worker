import type { DocumentHighlightInfo, DocumentHighlightKind } from '../DocumentHighlight/DocumentHighlight.ts'
import type { VirtualDomNode } from '../VirtualDomNode/VirtualDomNode.ts'
import * as VirtualDomElements from '../VirtualDomElements/VirtualDomElements.ts'

const getClassName = (kind: DocumentHighlightKind): string => {
  switch (kind) {
    case 'read':
      return 'EditorDocumentHighlight EditorDocumentHighlightRead'
    case 'write':
      return 'EditorDocumentHighlight EditorDocumentHighlightWrite'
    default:
      return 'EditorDocumentHighlight'
  }
}

export const getDocumentHighlightsVirtualDom = (infos: readonly DocumentHighlightInfo[] = []): readonly VirtualDomNode[] => {
  return infos.map(({ height, kind, width, x, y }) => ({
    childCount: 0,
    className: getClassName(kind),
    height,
    left: x,
    top: y,
    type: VirtualDomElements.Div,
    width,
  }))
}
