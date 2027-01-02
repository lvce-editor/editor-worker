import { expect, jest, test } from '@jest/globals'

const getPreference = jest.fn<(key: string) => Promise<any>>()
// getMany answers each key through the same handler, as the single-key reads did before the batch.
const getMany = async (keys: readonly string[]): Promise<readonly any[]> => Promise.all(keys.map((key) => getPreference(key)))
jest.unstable_mockModule('../src/parts/Preferences/Preferences.ts', () => ({
  get: getPreference,
  getMany: (keys: readonly string[]) => getMany(keys),
}))
const { getEditorPreferences } = await import('../src/parts/GetEditorPreferences/GetEditorPreferences.ts')

test.each([
  [true, undefined, true],
  [false, true, false],
  [undefined, true, true],
  [undefined, false, false],
  [undefined, undefined, false],
])('uses editor.codeLens %s and legacy editor.extensionCodeLens %s to produce %s', async (codeLens, legacyCodeLens, expected) => {
  const preferences: Record<string, unknown> = {
    'editor.codeLens': codeLens,
    'editor.extensionCodeLens': legacyCodeLens,
  }
  getPreference.mockImplementation(async (key) => preferences[key])
  expect((await getEditorPreferences()).codeLensEnabled).toBe(expected)
})

test('whitespace token combining defaults to enabled and respects explicit preferences', async () => {
  getPreference.mockResolvedValue(undefined)
  expect((await getEditorPreferences()).combineWhitespaceTokens).toBe(true)
  getPreference.mockImplementation(async (key) => (key === 'editor.combineWhitespaceTokens' ? true : undefined))
  expect((await getEditorPreferences()).combineWhitespaceTokens).toBe(true)
  getPreference.mockResolvedValue(false)
  expect((await getEditorPreferences()).combineWhitespaceTokens).toBe(false)
})

test('selected text occurrence matching defaults to case-sensitive and ignores invalid values', async () => {
  getPreference.mockResolvedValue(undefined)
  expect((await getEditorPreferences()).selectedTextOccurrenceMatching).toBe('caseSensitive')

  getPreference.mockImplementation(async (key) => (key === 'editor.selectedTextOccurrenceMatching' ? 'invalid' : undefined))
  expect((await getEditorPreferences()).selectedTextOccurrenceMatching).toBe('caseSensitive')

  getPreference.mockImplementation(async (key) => (key === 'editor.selectedTextOccurrenceMatching' ? 'caseInsensitive' : undefined))
  expect((await getEditorPreferences()).selectedTextOccurrenceMatching).toBe('caseInsensitive')
})

test('boolean preferences retain their defaults and explicit values', async () => {
  getPreference.mockResolvedValue(undefined)
  expect(await getEditorPreferences()).toMatchObject({
    breadcrumbsEnabled: false,
    diagnosticsEnabled: false,
    disableMonospaceOptimizations: false,
    dragAndDropEnabled: true,
    formatActions: 'post-save',
    formatOnSave: false,
    horizontalVirtualizationThreshold: 500,
    hoverDelay: 200,
    hoverEnabled: false,
    insertSpaces: true,
    messageDelay: 3000,
    roundedSelection: false,
  })
  for (const value of [false, true]) {
    getPreference.mockResolvedValue(value)
    expect(await getEditorPreferences()).toMatchObject({
      breadcrumbsEnabled: value,
      diagnosticsEnabled: value,
      disableMonospaceOptimizations: value,
      dragAndDropEnabled: value,
      formatOnSave: value,
      hoverEnabled: value,
      insertSpaces: value,
      roundedSelection: value,
    })
  }
})

test('format actions defaults to post-save and only accepts pre-save explicitly', async () => {
  getPreference.mockResolvedValue(undefined)
  expect((await getEditorPreferences()).formatActions).toBe('post-save')
  getPreference.mockImplementation(async (key) => (key === 'editor.formatActions' ? 'pre-save' : undefined))
  expect((await getEditorPreferences()).formatActions).toBe('pre-save')
  getPreference.mockImplementation(async (key) => (key === 'editor.formatActions' ? 'invalid' : undefined))
  expect((await getEditorPreferences()).formatActions).toBe('post-save')
})

test('horizontal virtualization threshold defaults to 500 and normalizes valid values', async () => {
  getPreference.mockResolvedValue(undefined)
  expect((await getEditorPreferences()).horizontalVirtualizationThreshold).toBe(500)
  getPreference.mockImplementation(async (key) => (key === 'editor.horizontalVirtualizationThreshold' ? '750' : undefined))
  expect((await getEditorPreferences()).horizontalVirtualizationThreshold).toBe(750)
  for (const value of [-1, 100_001, NaN, Infinity]) {
    getPreference.mockImplementation(async (key) => (key === 'editor.horizontalVirtualizationThreshold' ? value : undefined))
    expect((await getEditorPreferences()).horizontalVirtualizationThreshold).toBe(500)
  }
})

test('normalizes the hover delay and falls back for invalid values', async () => {
  getPreference.mockImplementation(async (key) => {
    if (key === 'editor.hoverDelay') {
      return '350'
    }
    return undefined
  })
  expect((await getEditorPreferences()).hoverDelay).toBe(350)

  getPreference.mockImplementation(async (key) => {
    if (key === 'editor.hoverDelay') {
      return -1
    }
    return undefined
  })
  expect((await getEditorPreferences()).hoverDelay).toBe(200)
})

test('normalizes the code lens delay and falls back for invalid values', async () => {
  getPreference.mockImplementation(async (key) => (key === 'editor.codeLensDelay' ? 1200 : undefined))
  expect((await getEditorPreferences()).codeLensDelay).toBe(1200)

  getPreference.mockResolvedValue(undefined)
  expect((await getEditorPreferences()).codeLensDelay).toBe(500)

  for (const value of ['750', -1, 10_001, NaN, Infinity, null]) {
    getPreference.mockImplementation(async (key) => (key === 'editor.codeLensDelay' ? value : undefined))
    expect((await getEditorPreferences()).codeLensDelay).toBe(500)
  }
})

test('normalizes the message delay and falls back for invalid values', async () => {
  getPreference.mockImplementation(async (key) => {
    if (key === 'editor.messageDelay') {
      return '4500'
    }
    return undefined
  })
  expect((await getEditorPreferences()).messageDelay).toBe(4500)

  for (const value of [-1, 10_001, NaN, Infinity]) {
    getPreference.mockImplementation(async (key) => (key === 'editor.messageDelay' ? value : undefined))
    expect((await getEditorPreferences()).messageDelay).toBe(3000)
  }
})

test('RTL defaults off and accepts only the boolean true', async () => {
  for (const value of [undefined, false, 'true', 1, true]) {
    getPreference.mockImplementation(async (key) => (key === 'editor.rtl' ? value : undefined))
    expect((await getEditorPreferences()).rtl).toBe(value === true)
  }
})

test('persistent syntax cache is disabled by default and requires explicit true', async () => {
  for (const value of [undefined, false, 'true', 1, true]) {
    getPreference.mockImplementation(async (key) => (key === 'editor.syntaxHighlightingCache' ? value : undefined))
    expect((await getEditorPreferences()).syntaxHighlightingCacheEnabled).toBe(value === true)
  }
})
