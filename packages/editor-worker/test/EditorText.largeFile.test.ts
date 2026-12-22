import { expect, test } from '@jest/globals'
import { getVisible } from '../src/parts/EditorText/EditorText.ts'

const createEditor = (lines: readonly string[]) => ({
  charWidth: 8,
  deltaX: 0,
  largeFile: true,
  lines,
  tabSize: 2,
  visibleLineIndices: [0],
  width: 80,
})

test('renders a bounded plain text viewport without loading a tokenizer', async () => {
  const editor = createEditor(['1234567890'.repeat(100_000)])
  const result = await getVisible(editor, true)
  expect(result).toStrictEqual({ differences: [0], horizontalVisibleRanges: [], textInfos: [['123456789012', 'Token Text']] })
  expect(editor).not.toHaveProperty('lineCache')
})

test('horizontal scrolling reveals the corresponding text', async () => {
  const editor = { ...createEditor(['0123456789abcdefghijk']), deltaX: 80 }
  expect(await getVisible(editor, false)).toStrictEqual({ differences: [0], horizontalVisibleRanges: [], textInfos: [['abcdefghijk', 'Token Text']] })
})

test('renders only visible rows and expands tabs in the viewport', async () => {
  const editor = { ...createEditor(['offscreen', '\tabc', 'last']), visibleLineIndices: [1, 2] }
  expect(await getVisible(editor, false)).toStrictEqual({
    differences: [0, 0],
    horizontalVisibleRanges: [],
    textInfos: [
      ['  abc', 'Token Text'],
      ['last', 'Token Text'],
    ],
  })
})

test('highlights a visible JSON property without tokenizing preceding rows', async () => {
  const editor = {
    ...createEditor(['[', '  {', '    "value": true', '  }', ']']),
    languageId: 'json',
    visibleLineIndices: [2],
    width: 160,
  }
  expect((await getVisible(editor, true)).textInfos).toStrictEqual([
    [
      ' '.repeat(4),
      'Token Text',
      '"',
      'Token Punctuation',
      'value',
      'Token JsonPropertyName',
      '"',
      'Token Punctuation',
      ':',
      'Token Punctuation',
      ' ',
      'Token Text',
      'true',
      'Token LanguageConstant',
    ],
  ])
  expect(editor).not.toHaveProperty('lineCache')
})

test('clips JSON tokens to the viewport after expanding tabs', async () => {
  const editor = { ...createEditor(['\t"message": "a\\"b"']), deltaX: 48, languageId: 'json', width: 40 }
  expect((await getVisible(editor, false)).textInfos).toStrictEqual([
    ['sage', 'Token JsonPropertyName', '"', 'Token Punctuation', ':', 'Token Punctuation', ' ', 'Token Text'],
  ])
})

test('renders only the visible slice of an oversized JSON line as plain text', async () => {
  const editor = { ...createEditor([`{"payload":"${'x'.repeat(1_000_000)}"}`]), deltaX: 800, languageId: 'json' }
  expect((await getVisible(editor, false)).textInfos).toStrictEqual([['x'.repeat(12), 'Token Text']])
})
