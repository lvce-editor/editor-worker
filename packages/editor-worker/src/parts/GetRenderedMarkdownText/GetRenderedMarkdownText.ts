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

interface WalkState {
  readonly nodes: readonly VirtualDomNode[]
  index: number
  current: string
  readonly lines: string[]
  preDepth: number
}

const breakLine = (state: WalkState) => {
  // inside <pre> blank lines are real content, elsewhere they are only layout
  if (state.preDepth > 0) {
    state.lines.push(state.current)
  } else if (state.current.trim() !== '') {
    state.lines.push(state.current.trimEnd())
  }
  state.current = ''
}

const appendText = (state: WalkState, value: string) => {
  if (state.preDepth > 0) {
    state.current += value
    return
  }
  // collapse whitespace like the browser does for normal text
  const collapsed = value.replace(/\s+/g, ' ')
  state.current += state.current === '' ? collapsed.trimStart() : collapsed
}

const visitNode = (state: WalkState): void => {
  const node = state.nodes[state.index]
  state.index++
  if (!node) {
    return
  }
  if (node.type === VirtualDomElements.Text) {
    appendText(state, (node as { text?: string }).text ?? '')
    return
  }
  if (node.type === VirtualDomElements.Br) {
    breakLine(state)
    return
  }
  const isBlock = blockElementTypes.has(node.type)
  const isPre = node.type === VirtualDomElements.Pre
  if (isBlock) {
    breakLine(state)
  }
  if (isPre) {
    state.preDepth++
  }
  for (let i = 0; i < node.childCount; i++) {
    visitNode(state)
  }
  if (isPre) {
    state.preDepth--
  }
  if (isBlock) {
    breakLine(state)
  }
}

/**
 * Returns the text that a rendered markdown hover shows, without markup that is not displayed
 * (link URLs, code fence markers, attributes). Block elements are separated by line breaks so
 * the result can be measured with the same wrapping rules as the rendered text.
 */
export const getRenderedMarkdownText = (nodes: readonly VirtualDomNode[]): string => {
  const state: WalkState = { nodes, index: 0, current: '', lines: [], preDepth: 0 }
  while (state.index < nodes.length) {
    visitNode(state)
  }
  breakLine(state)
  return state.lines.join('\n')
}
