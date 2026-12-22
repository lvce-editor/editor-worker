import { beforeEach, expect, jest, test } from '@jest/globals'

const storage = new Map<string, ArrayBuffer>()
const getCacheStorageItem = jest.fn(async (key: string) => (storage.has(key) ? { body: storage.get(key)! } : null))
const setCacheStorageItem = jest.fn(async (key: string, body: ArrayBuffer) => {
  storage.set(key, body)
  return { success: true }
})
const removeCacheStorageItem = jest.fn(async (key: string) => storage.delete(key))
const invoke = jest.fn<(...args: any[]) => Promise<any>>()
const fingerprint = jest.fn<(...args: any[]) => Promise<string>>(async () => 'implementation-v1')
const rendererInvoke = jest.fn<(...args: any[]) => Promise<any>>()

jest.unstable_mockModule('@lvce-editor/rpc-registry', () => ({
  CacheWorker: { getCacheStorageItem, removeCacheStorageItem, setCacheStorageItem },
  RendererWorker: { invoke: rendererInvoke },
  SyntaxHighlightingWorker: { invoke },
}))
jest.unstable_mockModule('../src/parts/TokenizerFingerprint/TokenizerFingerprint.ts', () => ({ getFingerprint: fingerprint }))
const { getTokensViewport2 } = await import('../src/parts/GetTokensViewport2/GetTokensViewport2.ts')
const TokenizerMap = await import('../src/parts/TokenizerMap/TokenizerMap.ts')
const TokenizerState = await import('../src/parts/TokenizerState/TokenizerState.ts')
const TokenizePlainText = await import('../src/parts/TokenizePlainText/TokenizePlainText.ts')
const SyntaxHighlightingState = await import('../src/parts/SyntaxHighlightingState/SyntaxHighlightingState.ts')

const tokenizeLine = jest.fn((line: string, previous: any) => ({
  state: { comment: line.includes('/*') || (previous.state.comment && !line.includes('*/')) },
  tokens: [previous.state.comment ? 60 : 1, line.length],
}))
const tokenizerId = TokenizerMap.register({ hasArrayReturn: true, initialLineState: { state: { comment: false } }, tokenizeLine })
const createEditor = (overrides: any = {}) => ({
  assetDir: '/build-a',
  id: 1,
  invalidStartIndex: 0,
  languageId: 'test',
  lifecycle: { disposed: false },
  lineCache: [],
  lines: ['/*', 'comment', '*/', 'code'],
  syntaxHighlightingCacheEnabled: true,
  tokenizerId,
  ...overrides,
})

beforeEach(() => {
  TokenizerState.setTokenizePath('plaintext', '')
  storage.clear()
  jest.clearAllMocks()
  SyntaxHighlightingState.setEnabled(false)
  TokenizerState.setTokenizePath('test', '/test.js')
})

test('disabled mode performs no storage reads, writes or fingerprint work', async () => {
  await getTokensViewport2(createEditor({ syntaxHighlightingCacheEnabled: false }), 0, 2, false)
  expect(getCacheStorageItem).not.toHaveBeenCalled()
  expect(setCacheStorageItem).not.toHaveBeenCalled()
  expect(fingerprint).not.toHaveBeenCalled()
})

test('a new editor reuses persisted tokens and reconstructs continuation state on a later scroll or edit', async () => {
  const cold = await getTokensViewport2(createEditor(), 0, 2, false)
  expect(tokenizeLine).toHaveBeenCalledTimes(2)
  const reopened = createEditor()
  expect(await getTokensViewport2(reopened, 0, 2, false)).toStrictEqual({
    ...cold,
    tokens: cold.tokens.map(({ tokens }: any) => ({ tokens })),
  })
  expect(tokenizeLine).toHaveBeenCalledTimes(2)
  const scrolled = await getTokensViewport2(reopened, 2, 4, false)
  expect(scrolled.tokens[0].tokens[0]).toBe(60)
  expect(tokenizeLine).toHaveBeenCalledTimes(6)
  const edited = createEditor({ lines: ['ordinary', 'changed', '*/', 'code'] })
  expect((await getTokensViewport2(edited, 0, 2, false)).tokens[1].tokens[0]).toBe(1)
  expect(tokenizeLine).toHaveBeenCalledTimes(8)
})

test('content, language, engine build and tokenizer graph changes miss the cache', async () => {
  await getTokensViewport2(createEditor(), 0, 2, false)
  for (const change of [{ lines: ['changed', 'comment'] }, { languageId: 'other' }, { assetDir: '/build-b' }]) {
    TokenizerState.setTokenizePath('other', '/other.js')
    tokenizeLine.mockClear()
    await getTokensViewport2(createEditor(change), 0, 2, false)
    expect(tokenizeLine).toHaveBeenCalledTimes(2)
  }
  TokenizerState.setTokenizePath('helper', '/new-helper.js')
  fingerprint.mockResolvedValueOnce('implementation-v2')
  tokenizeLine.mockClear()
  await getTokensViewport2(createEditor(), 0, 2, false)
  expect(tokenizeLine).toHaveBeenCalledTimes(2)
})

test('unavailable storage and corrupt entries fall back to tokenization', async () => {
  getCacheStorageItem.mockRejectedValueOnce(new Error('Storage disabled'))
  await expect(getTokensViewport2(createEditor(), 0, 2, false)).resolves.toHaveProperty('tokens')
  const key = storage.keys().next().value!
  storage.set(key, new ArrayBuffer(16))
  tokenizeLine.mockClear()
  await getTokensViewport2(createEditor(), 0, 2, false)
  expect(tokenizeLine).toHaveBeenCalledTimes(2)
  expect(removeCacheStorageItem).toHaveBeenCalled()
})

test('a worker cache hit does not claim lines were sent; a miss sends all lines to rebuild worker state', async () => {
  SyntaxHighlightingState.setEnabled(true)
  const response = { embeddedResults: [], tokenizersToLoad: [], tokens: [{ tokens: [1, 2] }] }
  invoke.mockResolvedValue(response)
  await getTokensViewport2(createEditor(), 0, 1, true)
  const reopened = createEditor()
  await getTokensViewport2(reopened, 0, 1, true)
  expect(invoke).toHaveBeenCalledTimes(1)
  await getTokensViewport2(reopened, 1, 2, true)
  expect(invoke).toHaveBeenCalledTimes(2)
  expect(invoke.mock.calls[1][4]).toBe(true)
  expect(invoke.mock.calls[1][6]).toStrictEqual(reopened.lines)
})

test('disposal while a cache read is pending prevents further highlighting and writes', async () => {
  const editor = createEditor()
  getCacheStorageItem.mockImplementationOnce(async () => {
    editor.lifecycle.disposed = true
    return null
  })
  expect(await getTokensViewport2(editor, 0, 2, false)).toStrictEqual({ embeddedResults: [], tokenizersToLoad: [], tokens: [] })
  expect(tokenizeLine).not.toHaveBeenCalled()
  expect(setCacheStorageItem).not.toHaveBeenCalled()
})

test('application source reads use the owning renderer RPC without transferring an AbortSignal', async () => {
  rendererInvoke.mockResolvedValue('export const tokenizeLine = () => 1')
  fingerprint.mockImplementationOnce(async (_paths, readSource) => {
    expect(await readSource('lvce-oss://-/tokenize.js')).toContain('tokenizeLine')
    return 'native-source'
  })
  await getTokensViewport2(createEditor({ applicationId: 'native-window' }), 0, 2, false)
  expect(rendererInvoke).toHaveBeenCalledWith('Application.execute', 'native-window', 'Ajax.getText', 'lvce-oss://-/tokenize.js', {
    cache: 'no-cache',
    retry: 0,
    timeout: 5000,
  })
})

for (const syncIncremental of [false, true]) {
  test(`built-in plain text renders only the viewport without syntax RPC or cache work (sync=${syncIncremental})`, async () => {
    SyntaxHighlightingState.setEnabled(true)
    const editor = createEditor({ languageId: 'plaintext', lines: ['before', '', 'é🙂\t', 'after'], tokenizerId: 0 })
    editor.lifecycle.sentLines = editor.lines
    const result = await getTokensViewport2(editor, 1, 3, syncIncremental)
    expect(result).toStrictEqual({
      embeddedResults: [],
      tokenizersToLoad: [],
      tokens: ['', 'é🙂\t'].map((line) => TokenizePlainText.tokenizeLine(line, TokenizePlainText.initialLineState)),
    })
    expect(invoke).not.toHaveBeenCalled()
    expect(getCacheStorageItem).not.toHaveBeenCalled()
    expect(setCacheStorageItem).not.toHaveBeenCalled()
    expect(fingerprint).not.toHaveBeenCalled()
    expect(editor.lifecycle.sentLines).toBeUndefined()
    expect(editor.invalidStartIndex).toBe(0)
    expect(editor.lineCache).toStrictEqual([])
  })
}

test('a contributed plaintext tokenizer receives all lines after local plain rendering', async () => {
  SyntaxHighlightingState.setEnabled(true)
  const editor = createEditor({ languageId: 'plaintext', syntaxHighlightingCacheEnabled: false, tokenizerId: 0 })
  await getTokensViewport2(editor, 0, 2, true)
  TokenizerState.setTokenizePath('plaintext', '/custom-plaintext.js')
  const response = { embeddedResults: [], tokenizersToLoad: [], tokens: [{ tokens: [42, 2] }] }
  invoke.mockResolvedValue(response)
  expect(await getTokensViewport2(editor, 0, 1, true)).toBe(response)
  expect(invoke).toHaveBeenCalledTimes(1)
  expect(invoke).toHaveBeenCalledWith(
    'GetTokensViewport.getTokensViewport',
    { invalidStartIndex: 0, languageId: 'plaintext' },
    0,
    1,
    true,
    1,
    editor.lines,
  )
})

test('a locally registered custom plaintext tokenizer is preserved', async () => {
  const editor = createEditor({ languageId: 'plaintext', syntaxHighlightingCacheEnabled: false })
  expect((await getTokensViewport2(editor, 0, 2, false)).tokens[1].tokens[0]).toBe(60)
  expect(tokenizeLine).toHaveBeenCalledTimes(2)
})

test('disposed plaintext does no rendering or worker invalidation', async () => {
  const editor = createEditor({ languageId: 'plaintext', lifecycle: { disposed: true, sentLines: ['sent'] }, tokenizerId: 0 })
  expect(await getTokensViewport2(editor, 0, 2, true)).toStrictEqual({ embeddedResults: [], tokenizersToLoad: [], tokens: [] })
  expect(editor.lifecycle.sentLines).toStrictEqual(['sent'])
  expect(invoke).not.toHaveBeenCalled()
})

test('the exact bundled plaintext tokenizer uses local tokens', async () => {
  SyntaxHighlightingState.setEnabled(true)
  TokenizerState.setTokenizePath('plaintext', '/build-a/extensions/builtin.language-basics-plaintext/src/tokenizePlaintext.js')
  const editor = createEditor({ languageId: 'plaintext', lines: ['text'], tokenizerId: 0 })
  expect((await getTokensViewport2(editor, 0, 1, true)).tokens[0].tokens).toStrictEqual([1, 4])
  expect(invoke).not.toHaveBeenCalled()
})

test('a similarly named external plaintext tokenizer is never treated as bundled', async () => {
  SyntaxHighlightingState.setEnabled(true)
  const response = { embeddedResults: [], tokenizersToLoad: [], tokens: [{ tokens: [42, 4] }] }
  invoke.mockResolvedValue(response)
  for (const assetDir of ['/different-build', undefined]) {
    TokenizerState.setTokenizePath('plaintext', '/build-a/extensions/builtin.language-basics-plaintext/src/tokenizePlaintext.js')
    const editor = createEditor({ assetDir, languageId: 'plaintext', syntaxHighlightingCacheEnabled: false, tokenizerId: 0 })
    expect(await getTokensViewport2(editor, 0, 1, true)).toBe(response)
  }
  expect(invoke).toHaveBeenCalledTimes(2)
})
