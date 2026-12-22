import { expect, jest, test } from '@jest/globals'
import type { EditorState } from '../src/parts/State/State.ts'

const ensureFont = jest.fn<(name: string, url: string) => Promise<void>>()
const getEditorPreferences = jest.fn<() => Promise<any>>()
const measureCharacterWidth = jest.fn<(fontWeight: number, fontSize: number, fontFamily: string, letterSpacing: number) => Promise<number>>()
const getPreference = jest.fn<(key: string) => Promise<any>>()
const getEditorGutterDecorations = jest.fn<(editor: EditorState) => Promise<readonly any[]>>()

jest.unstable_mockModule('../src/parts/Font/Font.ts', () => ({ ensure: ensureFont }))

jest.unstable_mockModule('../src/parts/GetEditorPreferences/GetEditorPreferences.ts', () => ({
  getEditorPreferences,
}))

jest.unstable_mockModule('../src/parts/MeasureCharacterWidth/MeasureCharacterWidth.ts', () => ({
  measureCharacterWidth,
}))

jest.unstable_mockModule('../src/parts/Preferences/Preferences.ts', () => ({
  get: getPreference,
}))

jest.unstable_mockModule('../src/parts/GetEditorGutterDecorations/GetEditorGutterDecorations.ts', () => ({
  getEditorGutterDecorations,
}))

const { handleSettingsChanged } = await import('../src/parts/HandleSettingsChanged/HandleSettingsChanged.ts')

test.each([false, true])('handleSettingsChanged reloads editor preferences and geometry (monospace disabled %s)', async (disabled) => {
  getEditorPreferences.mockResolvedValue({
    completionTriggerCharacters: ['.'],
    diagnosticsEnabled: false,
    disableMonospaceOptimizations: disabled,
    fontFamily: 'Fira Code',
    fontSize: 16,
    fontWeight: 500,
    formatActions: 'pre-save',
    highlightActiveLineNumber: false,
    hoverEnabled: true,
    isAutoClosingBracketsEnabled: true,
    isAutoClosingQuotesEnabled: true,
    isAutoClosingTagsEnabled: true,
    isQuickSuggestionsEnabled: true,
    letterSpacing: 1,
    lineNumbers: false,
    rowHeight: 24,
    selectedTextOccurrenceMatching: 'caseInsensitive',
    tabSize: 4,
  })
  getPreference.mockResolvedValue(true)
  getEditorGutterDecorations.mockResolvedValue([{ rowIndex: 1, type: 'modified' }])
  const state = {
    columnWidth: 9,
    deltaY: 40,
    diagnostics: [{ message: 'problem' }],
    height: 48,
    itemHeight: 20,
    lines: ['one', 'two', 'three', 'four'],
    minimumSliderSize: 20,
    rowHeight: 20,
    visualDecorations: [{ className: 'DiagnosticError' }],
    width: 800,
    x: 0,
    y: 0,
  } as unknown as EditorState

  const fontUrl = "url('/fonts/fira-code.woff2')"
  let fontLoaded = false
  ensureFont.mockImplementation(async () => {
    await Promise.resolve()
    fontLoaded = true
  })
  measureCharacterWidth.mockImplementation(async () => (fontLoaded ? 10 : 7))

  const result = await handleSettingsChanged(state, fontUrl)

  expect(ensureFont).toHaveBeenLastCalledWith('Fira Code', fontUrl)
  expect(measureCharacterWidth).toHaveBeenCalledWith(500, 16, 'Fira Code', 1)
  expect(getPreference).toHaveBeenCalledWith('editor.completionsOnType')
  expect(result).toStrictEqual(
    expect.objectContaining({
      charWidth: 10,
      columnWidth: 10,
      completionsOnType: true,
      diagnostics: [],
      fontFamily: 'Fira Code',
      fontSize: 16,
      fontWeight: 500,
      formatActions: 'pre-save',
      gutterDecorations: [{ rowIndex: 1, type: 'modified' }],
      highlightActiveLineNumber: false,
      hoverEnabled: true,
      isMonospaceFont: !disabled,
      itemHeight: 24,
      letterSpacing: 1,
      lineNumbers: false,
      maxLineY: 4,
      minLineY: 1,
      rowHeight: 24,
      selectedTextOccurrenceMatching: 'caseInsensitive',
      tabSize: 4,
      visualDecorations: [],
    }),
  )
  expect(getEditorGutterDecorations).toHaveBeenCalledWith(expect.objectContaining({ fontFamily: 'Fira Code', rowHeight: 24 }))

  getEditorPreferences.mockResolvedValue({ formatActions: 'post-save', rowHeight: 24 })
  const resultAfterSettingChange = await handleSettingsChanged(result)
  expect(resultAfterSettingChange.formatActions).toBe('post-save')
})

test('settings changes cannot reenable large file language services', async () => {
  getEditorPreferences.mockResolvedValue({
    breadcrumbsEnabled: true,
    diagnosticsEnabled: true,
    formatOnSave: true,
    hoverEnabled: true,
    minimapEnabled: true,
    rowHeight: 20,
  })
  measureCharacterWidth.mockResolvedValue(8)
  getPreference.mockResolvedValue(true)
  const state = {
    columnWidth: 8,
    deltaY: 0,
    diagnostics: [],
    height: 200,
    itemHeight: 20,
    largeFile: true,
    lines: ['text'],
    minimumSliderSize: 20,
    rowHeight: 20,
    width: 800,
    x: 0,
    y: 0,
  } as unknown as EditorState
  const result = await handleSettingsChanged(state)
  expect(result).toMatchObject({
    breadcrumbsEnabled: false,
    completionsOnType: false,
    diagnosticsEnabled: false,
    formatOnSave: false,
    hoverEnabled: false,
    largeFile: true,
    minimapEnabled: false,
  })
})
