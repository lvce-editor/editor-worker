import { afterEach, expect, jest, test } from '@jest/globals'
import { createMockRpc } from '@lvce-editor/rpc'
import * as GetRenderedMarkdownText from '../src/parts/GetRenderedMarkdownText/GetRenderedMarkdownText.ts'
import * as SyntaxHighlightingState from '../src/parts/SyntaxHighlightingState/SyntaxHighlightingState.ts'
import * as SyntaxHighlightingWorker from '../src/parts/SyntaxHighlightingWorker/SyntaxHighlightingWorker.ts'
import * as TokenizerState from '../src/parts/TokenizerState/TokenizerState.ts'
import * as VirtualDomElements from '../src/parts/VirtualDomElements/VirtualDomElements.ts'

const tokenizeCodeBlock = jest.fn<(...args: any[]) => Promise<any[]>>(async () => [])

jest.unstable_mockModule('../src/parts/TokenizeCodeBlock/TokenizeCodeBlock.ts', () => ({
  tokenizeCodeBlock,
}))

const HighlightMarkdownCodeBlocks = await import('../src/parts/HighlightMarkdownCodeBlocks/HighlightMarkdownCodeBlocks.ts')

// <p>Read</p><pre><code class="language-ts">const answer = 42
// console.log(answer)
// </code></pre>
const createCodeBlock = (language: string, code: string) => [
  { childCount: 1, type: VirtualDomElements.Pre },
  { childCount: 1, className: `language-${language}`, type: VirtualDomElements.Code },
  { childCount: 0, text: code, type: VirtualDomElements.Text },
]

afterEach(() => {
  tokenizeCodeBlock.mockClear()
})

TokenizerState.set('typescript', {})
TokenizerState.set('python', {})

test('replaces the plain text of a fenced block with token spans of the fence language', async () => {
  const code = 'const answer = 42\nconsole.log(answer)'
  tokenizeCodeBlock.mockResolvedValueOnce([
    ['const', 'Token Keyword', ' answer = ', 'Token Text', '42', 'Token Number'],
    ['console.log(answer)', 'Token Text'],
  ])

  const result = await HighlightMarkdownCodeBlocks.highlightMarkdownCodeBlocks(createCodeBlock('ts', code))

  expect(tokenizeCodeBlock).toHaveBeenCalledWith(code, 'typescript', '')
  expect(result).toStrictEqual([
    { childCount: 1, type: VirtualDomElements.Pre },
    { childCount: 5, className: 'language-ts', type: VirtualDomElements.Code },
    { childCount: 1, className: 'Token Keyword', type: VirtualDomElements.Span },
    { childCount: 0, text: 'const', type: VirtualDomElements.Text },
    { childCount: 1, className: 'Token Text', type: VirtualDomElements.Span },
    { childCount: 0, text: ' answer = ', type: VirtualDomElements.Text },
    { childCount: 1, className: 'Token Number', type: VirtualDomElements.Span },
    { childCount: 0, text: '42', type: VirtualDomElements.Text },
    { childCount: 0, text: '\n', type: VirtualDomElements.Text },
    { childCount: 1, className: 'Token Text', type: VirtualDomElements.Span },
    { childCount: 0, text: 'console.log(answer)', type: VirtualDomElements.Text },
  ])
})

test('keeps the text content and line breaks of the code block', async () => {
  const code = 'def f():\n    return 1'
  tokenizeCodeBlock.mockResolvedValueOnce([
    ['def', 'Token Keyword', ' f():', 'Token Text'],
    [' '.repeat(4), 'Token Text', 'return', 'Token Keyword', ' 1', 'Token Number'],
  ])
  const nodes = [
    { childCount: 1, type: VirtualDomElements.Pre },
    { childCount: 1, className: 'language-py', type: VirtualDomElements.Code },
    { childCount: 0, text: code, type: VirtualDomElements.Text },
  ]

  const result = await HighlightMarkdownCodeBlocks.highlightMarkdownCodeBlocks(nodes)

  expect(tokenizeCodeBlock).toHaveBeenCalledWith(code, 'python', '')
  expect(GetRenderedMarkdownText.getRenderedMarkdownText([{ childCount: 1, type: VirtualDomElements.Pre }, ...result.slice(1)])).toBe(code)
})

test('keeps a block with an unknown language as plain text', async () => {
  const nodes = createCodeBlock('unknown-language', 'value')

  const result = await HighlightMarkdownCodeBlocks.highlightMarkdownCodeBlocks(nodes)

  expect(result).toStrictEqual(nodes)
  expect(tokenizeCodeBlock).not.toHaveBeenCalled()
})

test('keeps a block without a language as plain text', async () => {
  const nodes = createCodeBlock('', 'value')
  nodes[1].className = ''

  const result = await HighlightMarkdownCodeBlocks.highlightMarkdownCodeBlocks(nodes)

  expect(result).toStrictEqual(nodes)
  expect(tokenizeCodeBlock).not.toHaveBeenCalled()
})

test('keeps the plain block when tokenizing fails', async () => {
  tokenizeCodeBlock.mockRejectedValueOnce(new Error('tokenizer failed'))
  const nodes = createCodeBlock('ts', 'const value = 1')

  const result = await HighlightMarkdownCodeBlocks.highlightMarkdownCodeBlocks(nodes)

  expect(result).toStrictEqual(nodes)
})

test('keeps the plain block when the tokens do not reproduce the code', async () => {
  tokenizeCodeBlock.mockResolvedValueOnce([['const value', 'Token Keyword']])
  const nodes = createCodeBlock('ts', 'const value = 1')

  const result = await HighlightMarkdownCodeBlocks.highlightMarkdownCodeBlocks(nodes)

  expect(result).toStrictEqual(nodes)
})

test('leaves inline code, paragraphs and links unchanged', async () => {
  const nodes = [
    { childCount: 1, type: VirtualDomElements.P },
    { childCount: 1, className: 'language-ts', type: VirtualDomElements.Span },
    { childCount: 0, text: 'value', type: VirtualDomElements.Text },
  ]

  const result = await HighlightMarkdownCodeBlocks.highlightMarkdownCodeBlocks(nodes)

  expect(result).toStrictEqual(nodes)
  expect(tokenizeCodeBlock).not.toHaveBeenCalled()
})

test('tokenizes fenced code in the syntax highlighting worker when syntax highlighting runs there', async () => {
  const tokenizeCodeBlockInWorker = jest.fn<(...args: any[]) => Promise<any[]>>(async () => [['const', 'Token Keyword']])
  SyntaxHighlightingWorker.set(createMockRpc({ commandMap: { 'Tokenizer.tokenizeCodeBlock': tokenizeCodeBlockInWorker } }))
  SyntaxHighlightingState.setEnabled(true)
  TokenizerState.setTokenizePath('rust', '/assets/tokenizeRust.js')
  try {
    const nodes = createCodeBlock('rust', 'const')

    const result = await HighlightMarkdownCodeBlocks.highlightMarkdownCodeBlocks(nodes)

    expect(tokenizeCodeBlockInWorker).toHaveBeenCalledWith('const', 'rust', '/assets/tokenizeRust.js')
    expect(tokenizeCodeBlock).not.toHaveBeenCalled()
    expect(result).toStrictEqual([
      { childCount: 1, type: VirtualDomElements.Pre },
      { childCount: 1, className: 'language-rust', type: VirtualDomElements.Code },
      { childCount: 1, className: 'Token Keyword', type: VirtualDomElements.Span },
      { childCount: 0, text: 'const', type: VirtualDomElements.Text },
    ])
  } finally {
    SyntaxHighlightingState.setEnabled(false)
  }
})

test('keeps a fenced block plain in the syntax highlighting worker when the language has no tokenize path', async () => {
  const tokenizeCodeBlockInWorker = jest.fn<(...args: any[]) => Promise<any[]>>(async () => [])
  SyntaxHighlightingWorker.set(createMockRpc({ commandMap: { 'Tokenizer.tokenizeCodeBlock': tokenizeCodeBlockInWorker } }))
  SyntaxHighlightingState.setEnabled(true)
  try {
    const nodes = createCodeBlock('nolanguagepath', 'value')

    const result = await HighlightMarkdownCodeBlocks.highlightMarkdownCodeBlocks(nodes)

    expect(result).toStrictEqual(nodes)
    expect(tokenizeCodeBlockInWorker).not.toHaveBeenCalled()
  } finally {
    SyntaxHighlightingState.setEnabled(false)
  }
})
