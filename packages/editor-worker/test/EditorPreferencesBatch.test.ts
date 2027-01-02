import { expect, jest, test } from '@jest/globals'

const invoke = jest.fn<(...args: readonly unknown[]) => Promise<unknown>>()
const getPreference = jest.fn<(key: string) => Promise<unknown>>()
jest.unstable_mockModule('@lvce-editor/rpc-registry', () => ({ RendererWorker: { getPreference, invoke } }))
const { getEditorPreferences } = await import('../src/parts/GetEditorPreferences/GetEditorPreferences.ts')
const EditorPreferences = await import('../src/parts/EditorPreferences/EditorPreferences.ts')

const values: Readonly<Record<string, unknown>> = {
  'breadcrumbs.enabled': true,
  'editor.autoClosingBrackets': true,
  'editor.autoClosingQuotes': true,
  'editor.codeLens': true,
  'editor.codeLensDelay': 750,
  'editor.combineWhitespaceTokens': false,
  'editor.detectIndentation': 'false',
  'editor.diagnostics': true,
  'editor.disableMonospaceOptimizations': true,
  'editor.dragAndDrop': false,
  'editor.extensionCodeLens': undefined,
  'editor.fontFamily': 'Mono',
  'editor.fontSize': 3,
  'editor.fontWeight': 700,
  'editor.formatActions': 'pre-save',
  'editor.formatOnSave': true,
  'editor.highlightActiveLineNumber': false,
  'editor.horizontalVirtualizationThreshold': 1234.9,
  'editor.hover': true,
  'editor.hoverDelay': -1,
  'editor.insertSpaces': false,
  'editor.letterSpacing': 1,
  'editor.lineHeight': 500,
  'editor.lineNumbers': true,
  'editor.linkedEditing': false,
  'editor.mergeConflictActions': true,
  'editor.messageDelay': 20_000,
  'editor.minimap.enabled': true,
  'editor.occurrencesHighlight': false,
  'editor.quickSuggestions': true,
  'editor.roundedSelection': true,
  'editor.rtl': true,
  'editor.selectedTextOccurrenceMatching': 'caseInsensitive',
  'editor.syntaxHighlightingCache': true,
  'editor.tabSize': 4,
  'editor.wordWrap': 'on',
}

const expected = {
  breadcrumbsEnabled: true,
  codeLensDelay: 750,
  codeLensEnabled: true,
  combineWhitespaceTokens: false,
  completionTriggerCharacters: ['.', '/'],
  detectIndentation: false,
  diagnosticsEnabled: true,
  disableMonospaceOptimizations: true,
  documentHighlightsEnabled: false,
  dragAndDropEnabled: false,
  fontFamily: 'Mono',
  fontSize: 10,
  fontWeight: 700,
  formatActions: 'pre-save',
  formatOnSave: true,
  highlightActiveLineNumber: false,
  horizontalVirtualizationThreshold: 1234,
  hoverDelay: 200,
  hoverEnabled: true,
  insertSpaces: false,
  isAutoClosingBracketsEnabled: true,
  isAutoClosingQuotesEnabled: true,
  isAutoClosingTagsEnabled: true,
  isQuickSuggestionsEnabled: true,
  letterSpacing: 1,
  lineNumbers: true,
  linkedEditingEnabled: false,
  mergeConflictActionsEnabled: true,
  messageDelay: 3000,
  minimapEnabled: true,
  roundedSelection: true,
  rowHeight: 100,
  rtl: true,
  selectedTextOccurrenceMatching: 'caseInsensitive',
  syntaxHighlightingCacheEnabled: true,
  tabSize: 4,
  wordWrap: true,
}

test('reads all editor preferences with one global Preferences.getMany request and normalizes them', async () => {
  invoke.mockImplementation(async (method, keys) => {
    if (method !== 'Preferences.getMany') throw new Error(`unexpected ${String(method)}`)
    return (keys as readonly string[]).map((key) => values[key])
  })
  expect(await getEditorPreferences()).toStrictEqual(expected)
  expect(invoke).toHaveBeenCalledTimes(1)
  expect(getPreference).not.toHaveBeenCalled()
})

test('single-value exports keep their defaults and clamping', async () => {
  getPreference.mockImplementation(async (key: string) => values[key])
  expect(await EditorPreferences.getFontSize()).toBe(10)
  expect(await EditorPreferences.getRowHeight()).toBe(100)
  expect(await EditorPreferences.getWordWrap()).toBe(true)
  expect(await EditorPreferences.getTabSize()).toBe(4)
  expect(await EditorPreferences.getLetterSpacing()).toBe(1)
  getPreference.mockResolvedValue(undefined)
  expect(await EditorPreferences.getFontSize()).toBe(15)
  expect(await EditorPreferences.getFontFamily()).toBe('Fira Code')
  expect(await EditorPreferences.getLetterSpacing()).toBe(0.5)
  expect(await EditorPreferences.getTabSize()).toBe(2)
  expect(await EditorPreferences.getFontWeight()).toBe(400)
  expect(await EditorPreferences.getWordWrap()).toBe(false)
})
