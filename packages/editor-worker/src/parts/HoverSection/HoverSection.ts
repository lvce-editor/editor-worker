import type { VirtualDomNode } from '../VirtualDomNode/VirtualDomNode.ts'

// The rendered hover of one extension.
export interface HoverSection {
  readonly documentationVirtualDom: readonly VirtualDomNode[]
  readonly lineInfos: readonly (readonly string[])[]
}
