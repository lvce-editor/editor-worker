import { beforeEach, expect, jest, test } from '@jest/globals'
import { ExtensionManagementWorker } from '@lvce-editor/rpc-registry'

const getDocumentSymbolsMock = jest.fn<(...args: readonly any[]) => Promise<any>>().mockResolvedValue([])
jest.unstable_mockModule('../src/parts/GetDocumentSymbols/GetDocumentSymbols.ts', () => ({ getDocumentSymbols: getDocumentSymbolsMock }))

const getVisibleTextMock: any = jest.fn()
const getVisibleSelectionsMock: any = jest.fn()
const getSyncIncrementalEnabledMock: any = jest.fn()

jest.unstable_mockModule('../src/parts/EditorText/EditorText.ts', () => ({
  getVisible: getVisibleTextMock,
}))

jest.unstable_mockModule('../src/parts/EditorSelection/EditorSelection.ts', () => ({
  getVisible: getVisibleSelectionsMock,
}))

jest.unstable_mockModule('../src/parts/SyncIncremental/SyncIncremental.ts', () => ({
  getEnabled: getSyncIncrementalEnabledMock,
}))

jest.unstable_mockModule('../src/parts/UpdateHorizontalLayout/UpdateHorizontalLayout.ts', () => ({
  updateHorizontalLayout: async (state: any) => state,
}))

const UpdateDerivedState = await import('../src/parts/UpdateDerivedState/UpdateDerivedState.ts')

beforeEach(() => {
  getVisibleTextMock.mockReset()
  getVisibleSelectionsMock.mockReset()
  getSyncIncrementalEnabledMock.mockReset()
  getSyncIncrementalEnabledMock.mockReturnValue(false)
})

test('updateDerivedState recomputes visible text data when lines changed but textInfos are stale', async () => {
  const oldTextInfos = [['old']]
  const oldDifferences = [['old-diff']]
  const oldState: any = {
    cursorWidth: 2,
    differences: oldDifferences,
    focused: true,
    fontFamily: 'Fira Code',
    fontSize: 14,
    fontWeight: 400,
    isMonospaceFont: true,
    letterSpacing: 0,
    lines: ['a'],
    maxLineY: 1,
    minLineY: 0,
    rowHeight: 20,
    selections: new Uint32Array([0, 0, 0, 0]),
    tabSize: 2,
    textInfos: oldTextInfos,
    width: 100,
  }
  const newState: any = {
    ...oldState,
    lines: ['aaaaa'],
  }
  getVisibleTextMock.mockResolvedValue({
    differences: [['new-diff']],
    textInfos: [['new']],
  })
  getVisibleSelectionsMock.mockResolvedValue({
    cursorInfos: ['cursor'],
    selectionInfos: ['selection'],
  })

  const result = await UpdateDerivedState.updateDerivedState(oldState, newState)

  expect(getVisibleTextMock).toHaveBeenCalledWith(newState, false)
  expect(result).toMatchObject({
    cursorInfos: ['cursor'],
    differences: [['new-diff']],
    selectionInfos: ['selection'],
    textInfos: [['new']],
  })
})

test('updateDerivedState skips visible text recomputation when textInfos are already fresh', async () => {
  const oldState: any = {
    cursorWidth: 2,
    differences: [['old-diff']],
    focused: true,
    fontFamily: 'Fira Code',
    fontSize: 14,
    fontWeight: 400,
    isMonospaceFont: true,
    letterSpacing: 0,
    lines: ['a'],
    maxLineY: 1,
    minLineY: 0,
    rowHeight: 20,
    selections: new Uint32Array([0, 0, 0, 0]),
    tabSize: 2,
    textInfos: [['old']],
    width: 100,
  }
  const newState: any = {
    ...oldState,
    cursorWidth: 3,
    differences: [['new-diff']],
    textInfos: [['new']],
  }
  getVisibleSelectionsMock.mockResolvedValue({
    cursorInfos: ['cursor'],
    selectionInfos: ['selection'],
  })

  await UpdateDerivedState.updateDerivedState(oldState, newState)

  expect(getVisibleTextMock).not.toHaveBeenCalled()
})

test('updateDerivedState rebuilds visible row indices after multiline edits', async () => {
  const oldState: any = {
    cursorWidth: 2,
    deltaY: 0,
    differences: [],
    finalDeltaY: 0,
    focused: true,
    foldingRanges: [],
    fontFamily: 'Fira Code',
    fontSize: 14,
    fontWeight: 400,
    height: 100,
    isMonospaceFont: true,
    itemHeight: 20,
    letterSpacing: 0,
    lines: ['a', 'b', 'c'],
    maxLineY: 3,
    minimumSliderSize: 20,
    minLineY: 0,
    numberOfVisibleLines: 5,
    rowHeight: 20,
    selections: new Uint32Array([0, 0, 0, 0]),
    tabSize: 2,
    textInfos: [],
    visibleLineIndices: [0, 1, 2],
    width: 100,
  }
  const newState = {
    ...oldState,
    lines: ['ac'],
  }
  getVisibleTextMock.mockResolvedValue({
    differences: [],
    textInfos: [],
  })
  getVisibleSelectionsMock.mockResolvedValue({
    cursorInfos: [],
    selectionInfos: [],
  })

  const result = await UpdateDerivedState.updateDerivedState(oldState, newState)

  expect(result.visibleLineIndices).toStrictEqual([0])
  expect(getVisibleTextMock).toHaveBeenCalledWith(expect.objectContaining({ visibleLineIndices: [0] }), false)
})

test('updateDerivedState recomputes text supplied for code lens rows that an edit clears', async () => {
  const lens = { extensionId: 'test', id: 1, label: 'Update example to 2.0.0', providerId: 'test' }
  const oldState: any = {
    codeLensEnabled: true,
    codeLensRows: { 1: [lens], 2: [lens] },
    cursorWidth: 2,
    deltaY: 0,
    differences: [0, 0],
    finalDeltaY: 0,
    focused: true,
    foldingRanges: [],
    fontFamily: 'Fira Code',
    fontSize: 14,
    fontWeight: 400,
    height: 80,
    isMonospaceFont: true,
    itemHeight: 20,
    letterSpacing: 0,
    lines: ['{', '  "a": "^1.0.0",', '  "b": "^1.0.0",', '}'],
    maxLineY: 2,
    minimumSliderSize: 20,
    minLineY: 0,
    numberOfVisibleLines: 4,
    rowHeight: 20,
    selections: new Uint32Array([0, 1, 0, 1]),
    tabSize: 2,
    textInfos: [
      ['{', 'Token'],
      ['  "a": "^1.0.0",', 'Token'],
    ],
    viewLineIndices: [0, -0x1_00_00_00_01, 1, -0x1_00_00_00_02, 2, 3],
    visibleLineIndices: [0, 1],
    visibleViewLineIndices: [0, -0x1_00_00_00_01, 1, -0x1_00_00_00_02],
    width: 100,
  }
  // Edit commands tokenize the rows of the layout that still has the code lens rows.
  const newState: any = {
    ...oldState,
    differences: [0, 0],
    lines: ['', '  "a": "^1.0.0",', '  "b": "^1.0.0",', '}'],
    textInfos: [[], ['  "a": "^1.0.0",', 'Token']],
  }
  const textInfos = [[], ['  "a": "^1.0.0",', 'Token'], ['  "b": "^1.0.0",', 'Token'], ['}', 'Token']]
  getVisibleTextMock.mockResolvedValue({
    differences: [0, 0, 0, 0],
    textInfos,
  })
  getVisibleSelectionsMock.mockResolvedValue({
    cursorInfos: [],
    selectionInfos: [],
  })

  const result = await UpdateDerivedState.updateDerivedState(oldState, newState)

  expect(result.codeLensRows).toBeUndefined()
  expect(result.visibleViewLineIndices).toStrictEqual([0, 1, 2, 3])
  expect(getVisibleTextMock).toHaveBeenCalledWith(expect.objectContaining({ visibleLineIndices: [0, 1, 2, 3] }), false)
  expect(result.textInfos).toBe(textInfos)
})

test('updateDerivedState repositions diagnostics after scrolling', async () => {
  const diagnostics = [
    {
      columnIndex: 0,
      endColumnIndex: 1,
      rowIndex: 1,
      type: 'warning',
    },
  ]
  const oldState: any = {
    charWidth: 8,
    cursorWidth: 2,
    diagnostics,
    differences: [],
    focused: true,
    fontFamily: 'monospace',
    fontSize: 14,
    fontWeight: 400,
    isMonospaceFont: true,
    letterSpacing: 0,
    lines: ['first', 'second'],
    maxLineY: 2,
    minLineY: 0,
    rowHeight: 20,
    selections: new Uint32Array([0, 0, 0, 0]),
    tabSize: 2,
    textInfos: [['first'], ['second']],
    visualDecorations: [{ height: 20, type: 'warning', width: 8, x: 0, y: 20 }],
    width: 100,
  }
  const newState: any = {
    ...oldState,
    differences: [],
    maxLineY: 3,
    minLineY: 1,
    textInfos: [['second']],
  }
  getVisibleSelectionsMock.mockResolvedValue({
    cursorInfos: [],
    selectionInfos: [],
  })

  const result = await UpdateDerivedState.updateDerivedState(oldState, newState)

  expect(result.visualDecorations).toStrictEqual([{ height: 20, type: 'warning', width: 8, x: 0, y: 0 }])
})

test('updateDerivedState does not query code actions when the cursor moves onto a diagnostic', async () => {
  using rpc = ExtensionManagementWorker.registerMockRpc({
    'Extensions.executeCodeActionProviders'() {
      return [{ kind: 'quickfix', name: "Fix 'semi' problem" }]
    },
  })
  const diagnostic = {
    code: 'semi',
    columnIndex: 10,
    endColumnIndex: 10,
    endRowIndex: 0,
    message: 'Missing semicolon',
    rowIndex: 0,
    source: 'eslint',
    type: 'error',
    uri: 'file:///test.ts',
  }
  const oldState: any = {
    cursorWidth: 2,
    diagnostics: [diagnostic],
    differences: [],
    focused: true,
    fontFamily: 'monospace',
    fontSize: 14,
    fontWeight: 400,
    isMonospaceFont: true,
    languageId: 'typescript',
    letterSpacing: 0,
    lightBulbRowIndex: -1,
    lines: ['const x=1'],
    maxLineY: 1,
    minLineY: 0,
    rowHeight: 20,
    selections: new Uint32Array([0, 0, 0, 0]),
    tabSize: 2,
    textInfos: [['const x=1']],
    uid: 1,
    uri: 'file:///test.ts',
    width: 100,
  }
  const newState = {
    ...oldState,
    selections: new Uint32Array([0, 10, 0, 10]),
  }
  getVisibleSelectionsMock.mockResolvedValue({ cursorInfos: [], selectionInfos: [] })

  const result = await UpdateDerivedState.updateDerivedState(oldState, newState)

  expect(result.lightBulbRowIndex).toBe(-1)
  expect(rpc.invocations).toStrictEqual([])

  // The light bulb stays visible while the cursor remains on a diagnostic in the same row.
  const withLightBulb = { ...oldState, lightBulbRowIndex: 0 }
  const retained = await UpdateDerivedState.updateDerivedState(withLightBulb, { ...withLightBulb, selections: new Uint32Array([0, 10, 0, 10]) })
  expect(retained.lightBulbRowIndex).toBe(0)
  const cleared = await UpdateDerivedState.updateDerivedState(retained, { ...retained, selections: new Uint32Array([0, 3, 0, 3]) })
  expect(cleared.lightBulbRowIndex).toBe(-1)
  expect(rpc.invocations).toStrictEqual([])
})

test('updateDerivedState refreshes gutter decorations after document text changes', async () => {
  using _rpc = ExtensionManagementWorker.registerMockRpc({
    'Extensions.executeProvidersByEvent': () => [[{ rowIndex: 0, type: 'modified' }]],
  })
  const oldState: any = {
    cursorWidth: 2,
    differences: [],
    focused: true,
    fontFamily: 'monospace',
    fontSize: 14,
    fontWeight: 400,
    gutterDecorations: [],
    isMonospaceFont: true,
    languageId: 'plaintext',
    letterSpacing: 0,
    lines: ['before'],
    maxLineY: 1,
    minLineY: 0,
    rowHeight: 20,
    selections: new Uint32Array([0, 0, 0, 0]),
    tabSize: 2,
    textInfos: [['before']],
    uri: 'file:///workspace/file.txt',
    width: 100,
  }
  const newState: any = {
    ...oldState,
    lines: ['after'],
  }
  getVisibleTextMock.mockResolvedValue({ differences: [], textInfos: [['after']] })
  getVisibleSelectionsMock.mockResolvedValue({ cursorInfos: [], selectionInfos: [] })

  const result = await UpdateDerivedState.updateDerivedState(oldState, newState)

  expect(result.gutterDecorations).toStrictEqual([{ rowIndex: 0, type: 'modified' }])
})

test('refreshes breadcrumb symbols after text edits but not cursor moves', async () => {
  const lines = ['{}']
  const oldState: any = { breadcrumbsEnabled: true, diagnostics: [], documentSymbols: [], lines, selections: new Uint32Array() }
  const symbols = [{ name: 'updated' }]
  getDocumentSymbolsMock.mockResolvedValue(symbols)
  getDocumentSymbolsMock.mockClear()
  getVisibleTextMock.mockResolvedValue({ differences: [], textInfos: [] })
  getVisibleSelectionsMock.mockResolvedValue([])
  const newState = { ...oldState, lines: ['{"updated": true}'] }
  const result = await UpdateDerivedState.updateDerivedState(oldState, newState)
  expect(result.documentSymbols).toBe(symbols)
  expect(getDocumentSymbolsMock).toHaveBeenCalledTimes(1)
  await UpdateDerivedState.updateDerivedState(result, { ...result, selections: new Uint32Array([0, 1, 0, 1]) })
  expect(getDocumentSymbolsMock).toHaveBeenCalledTimes(1)
})

test('horizontal scrolling refreshes diagnostics even when their source data is unchanged', async () => {
  const oldState: any = {
    charWidth: 8,
    deltaX: 500.5,
    diagnostics: [{ columnIndex: 70, endColumnIndex: 73, rowIndex: 0, type: 'error' }],
    differences: [-4.5],
    fontFamily: 'monospace',
    fontSize: 14,
    fontWeight: 400,
    isMonospaceFont: true,
    letterSpacing: 0,
    lines: ['a'.repeat(1000)],
    minLineY: 0,
    rowHeight: 20,
    tabSize: 4,
    textInfos: [['a']],
    width: 400,
  }
  getVisibleTextMock.mockResolvedValue({ differences: oldState.differences, textInfos: oldState.textInfos })
  getVisibleSelectionsMock.mockResolvedValue({ cursorInfos: [], selectionInfos: [] })
  const result = await UpdateDerivedState.updateDerivedState(oldState, { ...oldState, deltaX: 501 })
  expect(result.visualDecorations).toStrictEqual([{ height: 20, type: 'error', width: 24, x: 59, y: 0 }])
})

test('language changes refresh visible tokens even when the syntax worker shares one tokenizer id', async () => {
  const oldState: any = {
    differences: [],
    languageId: 'html',
    lines: ['code'],
    selections: new Uint32Array(),
    textInfos: [['embedded tokens']],
    tokenizerId: 0,
  }
  const newState = { ...oldState, languageId: 'plaintext' }
  getVisibleTextMock.mockResolvedValue({ differences: [], textInfos: [['plain text']] })
  getVisibleSelectionsMock.mockResolvedValue({ cursorInfos: [], selectionInfos: [] })
  const result = await UpdateDerivedState.updateDerivedState(oldState, newState)
  expect(getVisibleTextMock).toHaveBeenCalledWith(newState, false)
  expect(result.textInfos).toStrictEqual([['plain text']])
})

const createTypingState = (textDecorations: readonly any[] | undefined): any => ({
  charWidth: 8,
  cursorWidth: 2,
  deltaX: 0,
  deltaY: 0,
  differences: [],
  focused: true,
  fontFamily: 'monospace',
  fontSize: 14,
  fontWeight: 400,
  gutterDecorations: [],
  isMonospaceFont: true,
  languageId: 'plaintext',
  letterSpacing: 0,
  lines: ['before'],
  maxLineY: 1,
  minLineY: 0,
  rowHeight: 20,
  selections: new Uint32Array([0, 0, 0, 0]),
  tabSize: 2,
  textDecorations,
  textInfos: [['before']],
  uri: 'file:///workspace/file.txt',
  width: 100,
})

test('keeps unchanged text decorations so that typing does not replace the editor stylesheet', async () => {
  const decoration = { color: '#ff0000', endColumnIndex: 2, endRowIndex: 0, startColumnIndex: 1, startRowIndex: 0 }
  using _rpc = ExtensionManagementWorker.registerMockRpc({
    'Extensions.executeProvidersByEvent': (event: string) => (event === 'onEditorTextDecoration' ? [[{ ...decoration }]] : []),
  })
  getVisibleTextMock.mockResolvedValue({ differences: [], textInfos: [['after']] })
  getVisibleSelectionsMock.mockResolvedValue({ cursorInfos: [], selectionInfos: [] })
  const emptyState = createTypingState([])
  const emptyResult = await UpdateDerivedState.updateDerivedState(emptyState, { ...emptyState, lines: ['after'] }, true)
  expect(emptyResult.textDecorations).toStrictEqual([decoration])

  const decoratedState = createTypingState([decoration])
  const result = await UpdateDerivedState.updateDerivedState(decoratedState, { ...decoratedState, lines: ['after'] }, true)
  expect(result.textDecorations).toBe(decoratedState.textDecorations)
})

test('keeps an empty text decoration list between keystrokes and replaces changed decorations', async () => {
  const decoration = { color: '#ff0000', endColumnIndex: 2, endRowIndex: 0, startColumnIndex: 1, startRowIndex: 0 }
  let results: readonly unknown[] = []
  using _rpc = ExtensionManagementWorker.registerMockRpc({
    'Extensions.executeProvidersByEvent': (event: string) => (event === 'onEditorTextDecoration' ? results : []),
  })
  getVisibleTextMock.mockResolvedValue({ differences: [], textInfos: [['after']] })
  getVisibleSelectionsMock.mockResolvedValue({ cursorInfos: [], selectionInfos: [] })
  const emptyState = createTypingState([])
  const unchanged = await UpdateDerivedState.updateDerivedState(emptyState, { ...emptyState, lines: ['after'] }, true)
  expect(unchanged.textDecorations).toBe(emptyState.textDecorations)

  results = [[{ ...decoration, color: '#00ff00' }]]
  const decoratedState = createTypingState([decoration])
  const changed = await UpdateDerivedState.updateDerivedState(decoratedState, { ...decoratedState, lines: ['after'] }, true)
  expect(changed.textDecorations).not.toBe(decoratedState.textDecorations)
  expect(changed.textDecorations).toStrictEqual([{ ...decoration, color: '#00ff00' }])
})
