import { afterEach, beforeEach, expect, jest, test } from '@jest/globals'

const extensionManagementWorkerInvoke = jest.fn()
const extensionHostInvoke = jest.fn()
const getEditorPreferencesMock: any = jest.fn()
const getLanguagesMock: any = jest.fn()
const getVisibleMock: any = jest.fn()
const getTokenizerMock: any = jest.fn()
const loadTokenizerMock: any = jest.fn()
const measureCharacterWidthMock: any = jest.fn()
const readFileMock: any = jest.fn()
const rendererInvokeMock: any = jest.fn()

jest.unstable_mockModule('../src/parts/FileSystemWorker/FileSystemWorker.ts', () => ({
  invoke: (method: string, ...args: any[]) =>
    method === 'FileSystem.readFile'
      ? readFileMock(...args)
      : rendererInvokeMock('Application.execute', args[0], 'FileSystem.readFile', ...args.slice(2)),
}))

jest.unstable_mockModule('@lvce-editor/rpc-registry', () => ({
  ErrorWorker: {
    invoke: jest.fn(),
    prepare: jest.fn(),
  },
  ExtensionHost: {
    invoke: extensionHostInvoke,
    invokeAndTransfer: jest.fn(),
    set: jest.fn(),
  },
  ExtensionManagementWorker: {
    invoke: extensionManagementWorkerInvoke,
  },
  RendererWorker: {
    getPreference: jest.fn(),
    invoke: rendererInvokeMock,
    readFile: readFileMock,
  },
  SyntaxHighlightingWorker: {
    invoke: jest.fn(),
    invokeAndTransfer: jest.fn(),
    set: jest.fn(),
  },
  TextMeasurementWorker: {
    ensureFont: jest.fn(),
    invokeAndTransfer: jest.fn(),
    measureTextWidth: jest.fn<(text: string) => Promise<number>>().mockImplementation(async (text) => text.length * 8),
    measureTextWidths: jest
      .fn<(texts: readonly string[]) => Promise<readonly number[]>>()
      .mockImplementation(async (texts) => texts.map((text) => text.length * 8)),
    set: jest.fn(),
  },
}))

jest.unstable_mockModule('../src/parts/GetEditorPreferences/GetEditorPreferences.ts', () => ({
  getEditorPreferences: getEditorPreferencesMock,
}))

jest.unstable_mockModule('../src/parts/EditorText/EditorText.ts', () => ({
  getVisible: getVisibleMock,
}))

jest.unstable_mockModule('../src/parts/GetLanguages/GetLanguages.ts', () => ({
  getLanguages: getLanguagesMock,
}))

jest.unstable_mockModule('../src/parts/MeasureCharacterWidth/MeasureCharacterWidth.ts', () => ({
  measureCharacterWidth: measureCharacterWidthMock,
}))

jest.unstable_mockModule('../src/parts/Tokenizer/Tokenizer.ts', () => ({
  getTokenizer: getTokenizerMock,
  loadTokenizer: loadTokenizerMock,
}))

const LoadContent = await import('../src/parts/LoadContent/LoadContent.ts')
const EditorStates = await import('../src/parts/EditorStates/EditorStates.ts')
const { getAccurateColumnIndex } = await import('../src/parts/GetAccurateColumnIndex/GetAccurateColumnIndex.ts')
const { TextMeasurementWorker } = await import('@lvce-editor/rpc-registry')

const createState = () =>
  ({
    assetDir: '/test/assets',
    charWidth: 8,
    columnWidth: 0,
    completionTriggerCharacters: [],
    cursorWidth: 2,
    deltaX: 0,
    deltaY: 0,
    differences: [],
    embeds: [],
    focused: false,
    fontFamily: 'monospace',
    fontSize: 14,
    fontWeight: 400,
    height: 200,
    highlightedLine: -1,
    hoverEnabled: true,
    id: 1,
    initial: true,
    isMonospaceFont: false,
    itemHeight: 20,
    languageId: '',
    letterSpacing: 0,
    lineNumbers: true,
    lines: [],
    maxLineY: 0,
    minimumSliderSize: 20,
    minLineY: 0,
    numberOfVisibleLines: 0,
    platform: 1,
    rowHeight: 20,
    selections: new Uint32Array(),
    tabSize: 2,
    textInfos: [],
    tokenizerId: 0,
    uid: 1,
    uri: 'file:///test.txt',
    width: 300,
    x: 0,
    y: 0,
  }) as any

beforeEach(() => {
  extensionHostInvoke.mockReset()
  extensionManagementWorkerInvoke.mockReset()
  getEditorPreferencesMock.mockReset()
  getLanguagesMock.mockReset()
  getVisibleMock.mockReset()
  getTokenizerMock.mockReset()
  loadTokenizerMock.mockReset()
  measureCharacterWidthMock.mockReset()
  readFileMock.mockReset()
  rendererInvokeMock.mockReset()

  getEditorPreferencesMock.mockResolvedValue({
    completionTriggerCharacters: [],
    diagnosticsEnabled: false,
    fontFamily: 'monospace',
    fontSize: 14,
    fontWeight: 400,
    highlightActiveLineNumber: false,
    hoverEnabled: true,
    isAutoClosingBracketsEnabled: false,
    isAutoClosingQuotesEnabled: false,
    isAutoClosingTagsEnabled: false,
    isQuickSuggestionsEnabled: false,
    letterSpacing: 0,
    lineNumbers: true,
    rowHeight: 20,
    tabSize: 2,
  })
  getLanguagesMock.mockResolvedValue([{ extensions: ['.txt'], id: 'plaintext', tokenize: '' }])
  getVisibleMock.mockResolvedValue({ differences: [], textInfos: [] })
  getTokenizerMock.mockReturnValue({})
  measureCharacterWidthMock.mockResolvedValue(8)
})

afterEach(() => {
  EditorStates.dispose(2)
})

test.each<[string, boolean, boolean]>([
  ['Fira Code', true, false],
  ["'Fira Code'", true, false],
  ['Arial', false, false],
  ['Fira Code', false, true],
])('loadContent initializes monospace geometry for %s (optimized %s, disabled %s)', async (fontFamily, expectedMonospace, disabled) => {
  const preferences = await getEditorPreferencesMock()
  getEditorPreferencesMock.mockResolvedValue({ ...preferences, disableMonospaceOptimizations: disabled, fontFamily })
  readFileMock.mockResolvedValue('selectiontarget')

  const editor = await LoadContent.loadContent(createState(), undefined)

  expect(editor.isMonospaceFont).toBe(expectedMonospace)
  jest.mocked(TextMeasurementWorker.measureTextWidth).mockClear()
  const column = await getAccurateColumnIndex(
    editor.lines[0],
    editor.fontWeight,
    editor.fontSize,
    editor.fontFamily,
    editor.letterSpacing,
    editor.isMonospaceFont,
    editor.charWidth,
    editor.tabSize,
    24,
  )
  expect(column).toBe(3)
  expect(TextMeasurementWorker.measureTextWidth).toHaveBeenCalledTimes(expectedMonospace ? 0 : 1)
})

test('loadContent returns error state when reading file fails', async () => {
  readFileMock.mockRejectedValue(new Error('Failed to read file'))

  const result = await LoadContent.loadContent(createState(), undefined)

  expect(result.loadError).toBe('Failed to read file')
  expect(result.focused).toBe(true)
  expect(result.initial).toBe(false)
  expect(result.textInfos).toStrictEqual([])
  expect(result.height).toBe(200)
  expect(readFileMock).toHaveBeenCalledWith('file:///test.txt')
})

test('loadContent requests binary encoding when explicitly opened as text', async () => {
  readFileMock.mockResolvedValue('decoded file content')
  const state = { ...createState(), forceText: true }

  const result = await LoadContent.loadContent(state, undefined)

  expect(result.loadError).toBe('')
  expect(readFileMock).toHaveBeenCalledWith('file:///test.txt', 'binary')
})

test('loadContent identifies Fira Code as monospace before the first render', async () => {
  getEditorPreferencesMock.mockResolvedValue({
    fontFamily: "'Fira Code'",
    fontSize: 15,
    fontWeight: 400,
    letterSpacing: 0.5,
  })
  readFileMock.mockResolvedValue('{"name":"acceptance"}')

  const result = await LoadContent.loadContent(createState(), undefined)

  expect(result.isMonospaceFont).toBe(true)
})

test('loadContent does not focus the editor when focus is false and reading file fails', async () => {
  readFileMock.mockRejectedValue(new Error('Failed to read file'))

  const result = await LoadContent.loadContent(createState(), undefined, false, false)

  expect(result.loadError).toBe('Failed to read file')
  expect(result.focused).toBe(false)
})

test('loadContent shares a pending file read for the same application and uri', async () => {
  const { promise, resolve } = Promise.withResolvers<string>()
  readFileMock.mockReturnValue(promise)
  const firstLoad = LoadContent.loadContent(createState(), undefined)
  const secondLoad = LoadContent.loadContent({ ...createState(), id: 2 }, undefined)

  await new Promise((resolve) => setImmediate(resolve))
  expect(readFileMock).toHaveBeenCalledTimes(1)
  resolve('shared content')

  const [firstResult, secondResult] = await Promise.all([firstLoad, secondLoad])
  expect(firstResult.lines).toStrictEqual(['shared content'])
  expect(secondResult.lines).toStrictEqual(['shared content'])
})

test('loadContent keeps pending file reads separate across applications', async () => {
  rendererInvokeMock.mockImplementation(async (_method: string, applicationId: string) => `${applicationId} content`)
  const firstLoad = LoadContent.loadContent({ ...createState(), applicationId: 'first' }, undefined)
  const secondLoad = LoadContent.loadContent({ ...createState(), applicationId: 'second' }, undefined)

  const [firstResult, secondResult] = await Promise.all([firstLoad, secondLoad])

  expect(firstResult.lines).toStrictEqual(['first content'])
  expect(secondResult.lines).toStrictEqual(['second content'])
  expect(
    rendererInvokeMock.mock.calls.filter(
      ([method, , operation]: readonly unknown[]) => method === 'Application.execute' && operation === 'FileSystem.readFile',
    ),
  ).toHaveLength(2)
})

test('loadContent removes failed pending reads so a later load retries', async () => {
  readFileMock.mockRejectedValueOnce(new Error('Failed to read file')).mockResolvedValueOnce('retried content')

  const firstResult = await LoadContent.loadContent(createState(), undefined)
  const secondResult = await LoadContent.loadContent({ ...createState(), id: 2 }, undefined)

  expect(firstResult.loadError).toBe('Failed to read file')
  expect(secondResult.lines).toStrictEqual(['retried content'])
  expect(readFileMock).toHaveBeenCalledTimes(2)
})

test('loadContent forceReload bypasses a pending file read', async () => {
  const { promise, resolve } = Promise.withResolvers<string>()
  readFileMock.mockReturnValueOnce(promise).mockResolvedValueOnce('fresh content')
  const pendingLoad = LoadContent.loadContent(createState(), undefined)

  await new Promise((resolve) => setImmediate(resolve))
  const reloaded = await LoadContent.loadContent({ ...createState(), id: 2 }, undefined, false, true, true)

  expect(reloaded.lines).toStrictEqual(['fresh content'])
  expect(readFileMock).toHaveBeenCalledTimes(2)
  resolve('stale content')
  expect((await pendingLoad).lines).toStrictEqual(['stale content'])
})

test('loadContent reads again after a previous read completes', async () => {
  readFileMock.mockResolvedValueOnce('original content').mockResolvedValueOnce('changed externally')

  const firstResult = await LoadContent.loadContent(createState(), undefined)
  const secondResult = await LoadContent.loadContent({ ...createState(), id: 2 }, undefined)

  expect(firstResult.lines).toStrictEqual(['original content'])
  expect(secondResult.lines).toStrictEqual(['changed externally'])
  expect(readFileMock).toHaveBeenCalledTimes(2)
})

test('loadContent uses a matching cached file after checking filesystem metadata', async () => {
  rendererInvokeMock.mockImplementation(async (method: string) => {
    if (method === 'FileSystem.statWithMetadata') {
      return { mtimeMs: 123, size: 6, type: 7 }
    }
    if (method === 'CacheStorage.getEditorFileCache') {
      return 'cached'
    }
    return undefined
  })

  const result = await LoadContent.loadContent({ ...createState(), editorFileCacheEnabled: true }, undefined)

  expect(result.lines).toStrictEqual(['cached'])
  expect(readFileMock).not.toHaveBeenCalled()
  expect(rendererInvokeMock).toHaveBeenCalledWith('CacheStorage.getEditorFileCache', '', 'file:///test.txt', '[7,6,123]')
})

test('loadContent writes a cacheable file asynchronously after a cache miss', async () => {
  rendererInvokeMock.mockImplementation(async (method: string) => {
    if (method === 'FileSystem.statWithMetadata') {
      return { mtimeMs: 123, size: 4, type: 7 }
    }
    if (method === 'CacheStorage.getEditorFileCache') {
      return null
    }
    return undefined
  })
  readFileMock.mockResolvedValue('text')

  const result = await LoadContent.loadContent({ ...createState(), editorFileCacheEnabled: true }, undefined)
  await new Promise((resolve) => setImmediate(resolve))

  expect(result.lines).toStrictEqual(['text'])
  expect(rendererInvokeMock).toHaveBeenCalledWith('CacheStorage.setEditorFileCache', '', 'file:///test.txt', '[7,4,123]', 'text')
})

test('loadContent does not cache excluded files or files without reliable metadata', async () => {
  readFileMock.mockResolvedValue('secret')
  const excluded = await LoadContent.loadContent({ ...createState(), editorFileCacheEnabled: true, uri: 'file:///workspace/.env.local' }, undefined)
  rendererInvokeMock.mockImplementation(async (method: string, _applicationId: string, operation: string) => {
    if (method === 'Application.execute' && operation === 'FileSystem.statWithMetadata') {
      return { size: 6, type: 7 }
    }
    if (method === 'Application.execute' && operation === 'FileSystem.readFile') {
      return 'secret'
    }
    return undefined
  })
  const unsupportedStat = await LoadContent.loadContent({ ...createState(), editorFileCacheEnabled: true, id: 2 }, undefined)

  expect(excluded.lines).toStrictEqual(['secret'])
  expect(unsupportedStat.lines).toStrictEqual(['secret'])
  expect(rendererInvokeMock).not.toHaveBeenCalledWith('CacheStorage.getEditorFileCache', expect.anything(), expect.anything(), expect.anything())
  expect(rendererInvokeMock).not.toHaveBeenCalledWith(
    'CacheStorage.setEditorFileCache',
    expect.anything(),
    expect.anything(),
    expect.anything(),
    expect.anything(),
  )
})

test('loadContent caches files larger than 500 kB', async () => {
  rendererInvokeMock.mockImplementation(async (method: string) => {
    if (method === 'FileSystem.statWithMetadata') {
      return { mtimeMs: 123, size: 500_001, type: 7 }
    }
    if (method === 'CacheStorage.getEditorFileCache') {
      return null
    }
    return undefined
  })
  readFileMock.mockResolvedValue('large')

  const result = await LoadContent.loadContent({ ...createState(), editorFileCacheEnabled: true }, undefined)
  await new Promise((resolve) => setImmediate(resolve))

  expect(result.lines).toStrictEqual(['large'])
  expect(rendererInvokeMock).toHaveBeenCalledWith('CacheStorage.getEditorFileCache', '', 'file:///test.txt', '[7,500001,123]')
  expect(rendererInvokeMock).toHaveBeenCalledWith('CacheStorage.setEditorFileCache', '', 'file:///test.txt', '[7,500001,123]', 'large')
})

test('loadContent skips caching when metadata exceeds 10 MiB', async () => {
  rendererInvokeMock.mockResolvedValue({ mtimeMs: 123, size: 10 * 1024 * 1024 + 1, type: 7 })
  readFileMock.mockResolvedValue('large')

  const result = await LoadContent.loadContent({ ...createState(), editorFileCacheEnabled: true }, undefined)

  expect(result.lines).toStrictEqual(['large'])
  expect(rendererInvokeMock).not.toHaveBeenCalledWith('CacheStorage.getEditorFileCache', expect.anything(), expect.anything(), expect.anything())
  expect(rendererInvokeMock).not.toHaveBeenCalledWith(
    'CacheStorage.setEditorFileCache',
    expect.anything(),
    expect.anything(),
    expect.anything(),
    expect.anything(),
  )
})

test('loadContent skips caching when UTF-8 content exceeds 10 MiB', async () => {
  rendererInvokeMock.mockImplementation(async (method: string) => {
    if (method === 'FileSystem.statWithMetadata') {
      return { mtimeMs: 123, size: 10 * 1024 * 1024, type: 7 }
    }
    if (method === 'CacheStorage.getEditorFileCache') {
      return null
    }
    return undefined
  })
  readFileMock.mockResolvedValue('é'.repeat(5 * 1024 * 1024 + 1))

  const result = await LoadContent.loadContent({ ...createState(), editorFileCacheEnabled: true }, undefined)
  await new Promise((resolve) => setImmediate(resolve))

  expect(result.lines).toHaveLength(1)
  expect(rendererInvokeMock).not.toHaveBeenCalledWith(
    'CacheStorage.setEditorFileCache',
    expect.anything(),
    expect.anything(),
    expect.anything(),
    expect.anything(),
  )
})

test('loads a separate document for the same uri in another application', async () => {
  const source = { ...createState(), applicationId: 'source', id: 2, initial: false, lines: ['unsaved source'], modified: true, uid: 2 }
  EditorStates.set(2, source, source)
  rendererInvokeMock.mockResolvedValue('preview file')
  const preview = { ...createState(), applicationId: 'preview' }

  const result = await LoadContent.loadContent(preview, undefined)

  expect(result.lines).toStrictEqual(['preview file'])
  expect(result.modified).toBe(false)
  expect(result.applicationId).toBe('preview')
  expect(rendererInvokeMock).toHaveBeenCalledWith('Application.execute', 'preview', 'FileSystem.readFile', preview.uri)
  expect(EditorStates.get(2).newState.lines).toStrictEqual(['unsaved source'])
})

test('reuses an unsaved document only within its application', async () => {
  const source = { ...createState(), applicationId: 'source', id: 2, initial: false, lines: ['unsaved source'], modified: true, uid: 2 }
  EditorStates.set(2, source, source)
  rendererInvokeMock.mockClear()

  const result = await LoadContent.loadContent({ ...createState(), applicationId: 'source' }, undefined)

  expect(result.lines).toStrictEqual(['unsaved source'])
  expect(result.modified).toBe(true)
  expect(rendererInvokeMock.mock.calls).toStrictEqual([['Application.execute', 'source', 'Preferences.get', 'editor.completionsOnType']])
})

test('loadContent returns loaded text without requesting diagnostics', async () => {
  getEditorPreferencesMock.mockResolvedValue({
    completionTriggerCharacters: [],
    diagnosticsEnabled: true,
    fontFamily: 'monospace',
    fontSize: 14,
    fontWeight: 400,
    highlightActiveLineNumber: false,
    hoverEnabled: true,
    isAutoClosingBracketsEnabled: false,
    isAutoClosingQuotesEnabled: false,
    isAutoClosingTagsEnabled: false,
    isQuickSuggestionsEnabled: false,
    letterSpacing: 0,
    lineNumbers: true,
    rowHeight: 20,
    tabSize: 2,
  })
  readFileMock.mockResolvedValue('test')

  const result = await LoadContent.loadContent(createState(), undefined)

  expect(result.lines).toStrictEqual(['test'])
  expect(result.highlightActiveLineNumber).toBe(false)
  expect(result.hoverEnabled).toBe(true)
  expect(extensionHostInvoke).not.toHaveBeenCalled()
  expect(extensionManagementWorkerInvoke).not.toHaveBeenCalled()
})

test('loadContent does not focus the editor when focus is false', async () => {
  readFileMock.mockResolvedValue('test')

  const result = await LoadContent.loadContent(createState(), undefined, false, false)

  expect(result.lines).toStrictEqual(['test'])
  expect(result.focused).toBe(false)
})

test('loadContent uses a tokenizer from a later contribution for the same language', async () => {
  getLanguagesMock.mockResolvedValue([
    { extensions: ['.txt'], id: 'plaintext' },
    { id: 'plaintext', tokenize: '/test/tokenizePlainText.js' },
  ])
  readFileMock.mockResolvedValue('test')

  await LoadContent.loadContent(createState(), undefined)

  expect(loadTokenizerMock).toHaveBeenCalledWith('plaintext', '/test/tokenizePlainText.js')
})

test('loadContent restores a valid explicitly selected language mode', async () => {
  getLanguagesMock.mockResolvedValue([
    { extensions: ['.txt'], id: 'plaintext', tokenize: '' },
    { id: 'javascript', tokenize: '/test/tokenizeJavaScript.js' },
  ])
  readFileMock.mockResolvedValue('test')

  const result = await LoadContent.loadContent(createState(), { explicitLanguageId: 'javascript' })

  expect(result.languageId).toBe('javascript')
  expect(result.explicitLanguageId).toBe('javascript')
  expect(loadTokenizerMock).toHaveBeenCalledWith('javascript', '/test/tokenizeJavaScript.js')
})

test('loadContent ignores a saved language mode that is not registered', async () => {
  readFileMock.mockResolvedValue('test')

  const result = await LoadContent.loadContent(createState(), { explicitLanguageId: 'unknown' })

  expect(result.languageId).toBe('plaintext')
  expect(result.explicitLanguageId).toBeUndefined()
})

test('loadContent reuses unsaved content from another editor for the same uri', async () => {
  const existingEditor = {
    ...createState(),
    id: 2,
    initial: false,
    lines: ['unsaved content'],
    modified: true,
    redoStack: ['redo'],
    uid: 2,
    undoStack: ['undo'],
  }
  EditorStates.set(2, existingEditor, existingEditor)

  const result = await LoadContent.loadContent(createState(), undefined)

  expect(result.lines).toStrictEqual(['unsaved content'])
  expect(result.modified).toBe(true)
  expect(result.redoStack).toBe(existingEditor.redoStack)
  expect(result.undoStack).toBe(existingEditor.undoStack)
  expect(readFileMock).not.toHaveBeenCalled()
})

test('loadContent restores saved history when the file content is unchanged', async () => {
  readFileMock.mockResolvedValue('saved content')
  const redoStack = [['redo']]
  const undoStack = [['undo']]

  const result = await LoadContent.loadContent(createState(), {
    lines: ['saved content'],
    redoStack,
    undoStack,
  })

  expect(result.redoStack).toBe(redoStack)
  expect(result.undoStack).toBe(undoStack)
})

test('loadContent discards saved history when the file content changed', async () => {
  readFileMock.mockResolvedValue('changed externally')

  const result = await LoadContent.loadContent(createState(), {
    lines: ['saved content'],
    redoStack: [['redo']],
    undoStack: [['undo']],
  })

  expect(result.redoStack).toStrictEqual([])
  expect(result.undoStack).toStrictEqual([])
})

test('loadContent ignores malformed saved history', async () => {
  readFileMock.mockResolvedValue('saved content')

  const result = await LoadContent.loadContent(createState(), {
    lines: ['saved content'],
    redoStack: {},
    undoStack: [['undo']],
  })

  expect(result.redoStack).toStrictEqual([])
  expect(result.undoStack).toStrictEqual([])
})

for (const formatOnSave of [true, false]) {
  test(`loads formatOnSave=${formatOnSave} into the editor state`, async () => {
    const preferences = await getEditorPreferencesMock()
    getEditorPreferencesMock.mockResolvedValue({ ...preferences, formatOnSave })
    readFileMock.mockResolvedValue('let x=1')
    const result = await LoadContent.loadContent(createState(), undefined)
    expect(result.formatOnSave).toBe(formatOnSave)
  })
}

test('hot reload restores a draft and history even when the file is unavailable', async () => {
  readFileMock.mockRejectedValue(new Error('file removed while editing'))
  const undoStack = [['undo draft']]
  const redoStack = [['redo draft']]
  const result = await LoadContent.loadContent(createState(), {
    endOfLine: 'crlf',
    hotReload: true,
    lines: ['unsaved', 'draft'],
    modified: true,
    redoStack,
    undoStack,
  })
  expect(result.lines).toStrictEqual(['unsaved', 'draft'])
  expect(result.modified).toBe(true)
  expect(result.endOfLine).toBe('crlf')
  expect(result.undoStack).toBe(undoStack)
  expect(result.redoStack).toBe(redoStack)
  expect(readFileMock).not.toHaveBeenCalled()
})

test('ordinary reload never applies an unsaved draft snapshot without the explicit transient flag', async () => {
  readFileMock.mockResolvedValue('disk content')
  const result = await LoadContent.loadContent(createState(), {
    lines: ['unsaved draft'],
    modified: true,
    redoStack: [],
    undoStack: [],
  })
  expect(result.lines).toStrictEqual(['disk content'])
  expect(result.modified).toBe(false)
})

test('confirmed large files disable automatic services and tokenizer loading', async () => {
  getEditorPreferencesMock.mockResolvedValue({
    breadcrumbsEnabled: true,
    diagnosticsEnabled: true,
    formatOnSave: true,
    hoverEnabled: true,
    isQuickSuggestionsEnabled: true,
    minimapEnabled: true,
    rowHeight: 20,
  })
  readFileMock.mockResolvedValue('https://example.com\nconst x = 1')
  const result = await LoadContent.loadContent(createState(), undefined, true)
  expect(result).toMatchObject({
    breadcrumbsEnabled: false,
    completionsOnType: false,
    decorations: [],
    diagnosticsEnabled: false,
    formatOnSave: false,
    hoverEnabled: false,
    isQuickSuggestionsEnabled: false,
    largeFile: true,
    minimapEnabled: false,
  })
  expect(loadTokenizerMock).not.toHaveBeenCalled()
  expect(extensionManagementWorkerInvoke).not.toHaveBeenCalled()
})

test('large files automatically disable services and tokenizer loading', async () => {
  getEditorPreferencesMock.mockResolvedValue({
    breadcrumbsEnabled: true,
    diagnosticsEnabled: true,
    formatOnSave: true,
    hoverEnabled: true,
    isQuickSuggestionsEnabled: true,
    minimapEnabled: true,
    rowHeight: 20,
  })
  readFileMock.mockResolvedValue('x'.repeat(10 * 1024 * 1024 + 1))
  const result = await LoadContent.loadContent(createState(), undefined)
  expect(result).toMatchObject({
    breadcrumbsEnabled: false,
    diagnosticsEnabled: false,
    formatOnSave: false,
    hoverEnabled: false,
    isQuickSuggestionsEnabled: false,
    largeFile: true,
    minimapEnabled: false,
  })
  expect(loadTokenizerMock).not.toHaveBeenCalled()
  expect(extensionManagementWorkerInvoke).not.toHaveBeenCalled()
})

test('large file mode survives restoring saved state', async () => {
  readFileMock.mockResolvedValue('text')
  const result = await LoadContent.loadContent(createState(), { largeFile: true })
  expect(result.largeFile).toBe(true)
  expect(loadTokenizerMock).not.toHaveBeenCalled()
})

test('split editors inherit large file mode and unsaved content', async () => {
  const source = { ...createState(), id: 2, initial: false, largeFile: true, lines: ['edited'], modified: true }
  EditorStates.set(2, source, source)
  const result = await LoadContent.loadContent(createState(), undefined)
  expect(result).toMatchObject({ largeFile: true, lines: ['edited'], modified: true })
  expect(readFileMock).not.toHaveBeenCalled()
  expect(loadTokenizerMock).not.toHaveBeenCalled()
})

test('closing while a file read is pending does not create document lines or request tokenization', async () => {
  const { promise, resolve } = Promise.withResolvers<string>()
  const started = Promise.withResolvers<void>()
  readFileMock.mockImplementation(() => {
    started.resolve()
    return promise
  })
  const state = { ...createState(), lifecycle: { disposed: false } }
  const pending = LoadContent.loadContent(state, undefined)
  await started.promise
  state.lifecycle.disposed = true
  resolve('large document contents')
  expect(await pending).toBe(state)
  expect(loadTokenizerMock).not.toHaveBeenCalled()
  expect(getVisibleMock).not.toHaveBeenCalled()
})
