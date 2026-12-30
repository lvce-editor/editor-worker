import type { VirtualDomNode } from '../VirtualDomNode/VirtualDomNode.ts'
import * as VirtualDomElements from '../VirtualDomElements/VirtualDomElements.ts'

// Elements that start on a new line in the rendered hover.
const blockElementTypes = new Set<number>([
  VirtualDomElements.Article,
  VirtualDomElements.Aside,
  VirtualDomElements.Dd,
  VirtualDomElements.Dl,
  VirtualDomElements.Div,
  VirtualDomElements.Figcaption,
  VirtualDomElements.Figure,
  VirtualDomElements.Footer,
  VirtualDomElements.H1,
  VirtualDomElements.H2,
  VirtualDomElements.H3,
  VirtualDomElements.H4,
  VirtualDomElements.H5,
  VirtualDomElements.H6,
  VirtualDomElements.Header,
  VirtualDomElements.Hr,
  VirtualDomElements.Li,
  VirtualDomElements.Ol,
  VirtualDomElements.P,
  VirtualDomElements.Pre,
  VirtualDomElements.Section,
  VirtualDomElements.Table,
  VirtualDomElements.Tr,
  VirtualDomElements.Ul,
])

// Returns the text that a rendered markdown hover shows, without markup that is not displayed
// (link URLs, code fence markers, attributes). Block elements are separated by line breaks so
// the result can be measured with the same wrapping rules as the rendered text.
export const getRenderedMarkdownText = (nodes: readonly VirtualDomNode[]): string => {
  const lines: string[] = []
  let current = ''
  let index = 0
  let preDepth = 0

  const breakLine = (): void => {
    // inside <pre> blank lines are real content, elsewhere they are only layout
    if (preDepth > 0) {
      lines.push(current)
    } else if (current.trim() !== '') {
      lines.push(current.trimEnd())
    }
    current = ''
  }

  const appendText = (value: string): void => {
    if (preDepth > 0) {
      current += value
      return
    }
    // collapse whitespace like the browser does for normal text
    const collapsed = value.replaceAll(/\s+/g, ' ')
    current += current === '' ? collapsed.trimStart() : collapsed
  }

  const visitNode = (): void => {
    const node = nodes[index]
    index++
    if (!node) {
      return
    }
    if (node.type === VirtualDomElements.Text) {
      appendText((node as { text?: string }).text ?? '')
      return
    }
    if (node.type === VirtualDomElements.Br) {
      breakLine()
      return
    }
    const isBlock = blockElementTypes.has(node.type)
    const isPre = node.type === VirtualDomElements.Pre
    if (isBlock) {
      breakLine()
    }
    if (isPre) {
      preDepth++
    }
    for (let i = 0; i < node.childCount; i++) {
      visitNode()
    }
    if (isPre) {
      preDepth--
    }
    if (isBlock) {
      breakLine()
    }
  }

  while (index < nodes.length) {
    visitNode()
  }
  breakLine()
  return lines.join('\n')
}
