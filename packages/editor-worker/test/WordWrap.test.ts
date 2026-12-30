import { expect, jest, test } from '@jest/globals'

const measureTextWidths = jest.fn<(texts: readonly string[], ...options: readonly any[]) => Promise<readonly number[]>>()
jest.unstable_mockModule('../src/parts/MeasureTextWidth/MeasureTextWidth.ts', () => ({ measureTextWidth: jest.fn(), measureTextWidths }))
const { getWrapBreaks, getWrapWidth } = await import('../src/parts/WordWrap/WordWrap.ts')
const { updateHorizontalLayout } = await import('../src/parts/UpdateHorizontalLayout/UpdateHorizontalLayout.ts')

const createEditor = (overrides = {}): any => ({
  charWidth: 10,
  cursorWidth: 2,
  deltaX: 30,
  fontFamily: 'test',
  fontSize: 14,
  fontWeight: 400,
  gutterWidth: 0,
  isMonospaceFont: true,
  letterSpacing: 0,
  lifecycle: { disposed: false },
  lines: ['short', 'hello big world', '', 'hello big world'],
  tabSize: 2,
  width: 116,
  wordWrap: true,
  ...overrides,
})

const measureWide = async (texts: readonly string[]): Promise<readonly number[]> => texts.map((text) => text.length * 20)

test('reserves space for the gutter, cursor and scroll bar', () => {
  expect(getWrapWidth(createEditor())).toBe(100)
  expect(getWrapWidth(createEditor({ gutterWidth: 30 }))).toBe(70)
  expect(getWrapWidth(createEditor({ width: 1 }))).toBe(40)
})

test('returns continuation columns of wrapped rows only', () => {
  expect(getWrapBreaks(createEditor())).toStrictEqual({ 1: [10], 3: [10] })
})

test('is disabled without the setting, without a size and for large files', () => {
  expect(getWrapBreaks(createEditor({ wordWrap: false }))).toBeUndefined()
  expect(getWrapBreaks(createEditor({ width: 0 }))).toBeUndefined()
  expect(getWrapBreaks(createEditor({ largeFile: true }))).toBeUndefined()
  expect(getWrapBreaks(createEditor({ lines: ['short'] }))).toBeUndefined()
})

test('reuses equal results', () => {
  const wrapBreaks = { 1: [10], 3: [10] }
  expect(getWrapBreaks(createEditor({ wrapBreaks }))).toBe(wrapBreaks)
})

test('uses measured widths and prevents horizontal scrolling', async () => {
  measureTextWidths.mockImplementation(measureWide)
  const editor = createEditor({ isMonospaceFont: false, lines: ['ab', 'abc def ghi'] })
  expect(getWrapBreaks(editor)).toStrictEqual({ 1: [8] })
  const updated = await updateHorizontalLayout(editor)
  expect(updated).toMatchObject({ deltaX: 0, longestLineWidth: 0 })
  expect(getWrapBreaks(updated)).toStrictEqual({ 1: [4, 8] })
})

test('splits measured words that are wider than the editor', async () => {
  measureTextWidths.mockImplementation(measureWide)
  const updated = await updateHorizontalLayout(createEditor({ isMonospaceFont: false, lines: ['abcdefghijkl'] }))
  // The hidden-gutter inset narrows the wrap width from 100px to 94px
  expect(getWrapBreaks(updated)).toStrictEqual({ 0: [4, 8] })
})

test('measures only changed lines after an edit and all lines after a resize', async () => {
  measureTextWidths.mockImplementation(measureWide)
  const editor = await updateHorizontalLayout(createEditor({ isMonospaceFont: false, lines: ['abc def', 'ghi jkl'] }))
  measureTextWidths.mockClear()
  const edited = await updateHorizontalLayout({ ...editor, lines: ['abc def', 'new jkl'] })
  expect(getWrapBreaks(edited)).toStrictEqual({ 0: [4], 1: [4] })
  expect(measureTextWidths.mock.calls.flatMap(([texts]) => texts)).toStrictEqual(['new jkl', ' ', '  ', 'new', 'jkl'])
  const resized = await updateHorizontalLayout({ ...edited, width: 400 })
  expect(getWrapBreaks(resized)).toBeUndefined()
})

test('measures wide characters in a monospace font', async () => {
  // The measurement worker assumes that all characters have the same width in a monospace font
  measureTextWidths.mockImplementation(async (texts, _fontWeight, _fontSize, _fontFamily, _letterSpacing, isMonospaceFont) =>
    texts.map((text) => text.length * (isMonospaceFont ? 10 : 20)),
  )
  const updated = await updateHorizontalLayout(createEditor({ lines: ['漢字漢字漢字漢', '漢字'] }))
  expect(getWrapBreaks(updated)).toStrictEqual({ 0: [4] })
  measureTextWidths.mockClear()
  await updateHorizontalLayout({ ...updated, lines: ['漢字漢字漢字漢', '漢字', 'abc'] })
  expect(measureTextWidths).toHaveBeenCalledTimes(1)
})
