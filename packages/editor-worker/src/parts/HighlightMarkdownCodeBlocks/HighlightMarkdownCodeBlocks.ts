import type { VirtualDomNode } from '../VirtualDomNode/VirtualDomNode.ts'
import * as SyntaxHighlightingState from '../SyntaxHighlightingState/SyntaxHighlightingState.ts'
import * as SyntaxHighlightingWorker from '../SyntaxHighlightingWorker/SyntaxHighlightingWorker.ts'
import * as TokenizeCodeBlock from '../TokenizeCodeBlock/TokenizeCodeBlock.ts'
import * as TokenizerState from '../TokenizerState/TokenizerState.ts'
import * as VirtualDomElements from '../VirtualDomElements/VirtualDomElements.ts'
import { text } from '../VirtualDomHelpers/VirtualDomHelpers.ts'

const languageClassPrefix = 'language-'

// Common fence names that differ from the language ids used by the language extensions.
const languageAliases: Record<string, string> = {
  js: 'javascript',
  jsx: 'javascriptreact',
  py: 'python',
  ts: 'typescript',
  tsx: 'typescriptreact',
}

const getFenceLanguageId = (node: VirtualDomNode): string => {
  if (node.type !== VirtualDomElements.Code) {
    return ''
  }
  const { className } = node as { className?: string }
  if (typeof className !== 'string' || !className.startsWith(languageClassPrefix)) {
    return ''
  }
  const fence = className.slice(languageClassPrefix.length).trim().toLowerCase()
  return languageAliases[fence] || fence
}

const isTextNode = (node: VirtualDomNode | undefined): node is VirtualDomNode & { text: string } =>
  node !== undefined && node.type === VirtualDomElements.Text && typeof (node as { text?: unknown }).text === 'string'

interface HighlightedCode {
  readonly childCount: number
  readonly children: readonly VirtualDomNode[]
}

const getLineInfosText = (lineInfos: LineInfos): string => {
  return lineInfos.map((lineInfo) => lineInfo.filter((_, index) => index % 2 === 0).join('')).join('\n')
}

// One span per token, with newlines kept as text so that the text content and the line structure stay the same as the plain code block.
const getHighlightedChildren = (lineInfos: LineInfos): HighlightedCode => {
  const children: VirtualDomNode[] = []
  let childCount = 0
  for (const [lineIndex, lineInfo] of lineInfos.entries()) {
    if (lineIndex > 0) {
      children.push(text('\n'))
      childCount++
    }
    for (let i = 0; i < lineInfo.length; i += 2) {
      const tokenText = lineInfo[i]
      if (!tokenText) {
        continue
      }
      const tokenClass = lineInfo[i + 1]
      children.push({ childCount: 1, className: tokenClass, type: VirtualDomElements.Span }, text(tokenText))
      childCount++
    }
  }
  return { childCount, children }
}

const getHighlightedCode = (lineInfos: LineInfos, code: string): HighlightedCode | undefined => {
  if (getLineInfosText(lineInfos) !== code) {
    return undefined
  }
  return getHighlightedChildren(lineInfos)
}

type LineInfos = readonly (readonly string[])[]

const tokenizeInSyntaxHighlightingWorker = async (languageId: string, code: string, tokenizerPath: string): Promise<LineInfos | undefined> => {
  // with syntax highlighting in a worker, the tokenizers are loaded there and are not registered in this worker
  if (!tokenizerPath) {
    return undefined
  }
  // @ts-ignore
  const lineInfos: unknown = await SyntaxHighlightingWorker.invoke('Tokenizer.tokenizeCodeBlock', code, languageId, tokenizerPath)
  return Array.isArray(lineInfos) ? (lineInfos as LineInfos) : undefined
}

const tokenizeInEditorWorker = async (languageId: string, code: string, tokenizerPath: string): Promise<LineInfos | undefined> => {
  const isRegistered = TokenizerState.has(languageId)
  // a language without a registered tokenizer stays plain text
  if (!isRegistered && !tokenizerPath) {
    return undefined
  }
  const lineInfos = await TokenizeCodeBlock.tokenizeCodeBlock(code, languageId, isRegistered ? '' : tokenizerPath)
  return TokenizerState.has(languageId) ? lineInfos : undefined
}

const highlightCodeBlock = async (languageId: string, code: string): Promise<HighlightedCode | undefined> => {
  const tokenizerPath = TokenizerState.getTokenizePath(languageId)
  const lineInfos = SyntaxHighlightingState.getEnabled()
    ? await tokenizeInSyntaxHighlightingWorker(languageId, code, tokenizerPath)
    : await tokenizeInEditorWorker(languageId, code, tokenizerPath)
  return lineInfos ? getHighlightedCode(lineInfos, code) : undefined
}

// Hover documentation renders fenced code blocks as plain text. Tokenize them with the language of the fence,
// so they get the same token classes as the editor, and keep the plain block when that is not possible.
export const highlightMarkdownCodeBlocks = async (nodes: readonly VirtualDomNode[]): Promise<readonly VirtualDomNode[]> => {
  const result: VirtualDomNode[] = []
  for (let index = 0; index < nodes.length; index++) {
    const node = nodes[index]
    const languageId = getFenceLanguageId(node)
    const textNode = nodes[index + 1]
    if (!languageId || node.childCount !== 1 || !isTextNode(textNode)) {
      result.push(node)
      continue
    }
    let highlighted: HighlightedCode | undefined
    try {
      highlighted = await highlightCodeBlock(languageId, textNode.text)
    } catch {
      highlighted = undefined
    }
    if (!highlighted) {
      result.push(node)
      continue
    }
    result.push({ ...node, childCount: highlighted.childCount }, ...highlighted.children)
    index++
  }
  return result
}
