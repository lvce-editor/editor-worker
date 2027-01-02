import type { HoverSection } from '../HoverSection/HoverSection.ts'
import type { Rectangle } from '../Rectangle/Rectangle.ts'
import type { VirtualDomNode } from '../VirtualDomNode/VirtualDomNode.ts'

export interface HoverState extends Rectangle {
  // Hovers of further extensions, shown below the first one.
  readonly additionalSections?: readonly HoverSection[]
  readonly commands: readonly VirtualDomNode[]
  readonly content: string
  readonly diagnostics: any[]
  readonly documentation: string
  readonly documentationVirtualDom: readonly VirtualDomNode[]
  readonly editorUid: number
  readonly lineInfos: readonly (readonly string[])[]
  readonly uid: number
}
