import { expect, jest, test } from '@jest/globals'
import * as DecorationType from '../src/parts/DecorationType/DecorationType.ts'
jest.unstable_mockModule('../src/parts/MeasureTextWidthSlow/MeasureTextWidthSlow.ts', () => ({
  measureTextWidthSlow: async (text: string) => text.length * 10,
}))
jest.unstable_mockModule('../src/parts/MeasureTextWidthsSlow/MeasureTextWidthsSlow.ts', () => ({
  measureTextWidthsSlow: async (texts: readonly string[]) => texts.map((text) => text.length * 10),
}))
const EditorText = await import('../src/parts/EditorText/EditorText.ts')

test('getVisible - link decorations split tokens correctly', async () => {
  const editor = {
    averageCharWidth: 9,
    charWidth: 9,
    columnWidth: 9,
    cursorWidth: 2,
    decorations: [
      2, // offset for 'https://example.com' starting at position 2
      19, // length
      DecorationType.Link,
      0, // modifiers
    ],
    deltaX: 0,
    deltaY: 0,
    fontFamily: 'monospace',
    fontSize: 14,
    fontWeight: 400,
    height: 600,
    id: 1,
    invalidStartIndex: 0,
    isMonospaceFont: true,
    languageId: 'plaintext',
    letterSpacing: 0,
    lineCache: [
      {
        state: { state: 1 },
        tokens: [1, 28], // One token for the entire line (plaintext)
      },
    ],
    lines: ['  https://example.com more'],
    minLineY: 0,
    numberOfVisibleLines: 30,
    rowHeight: 20,
    selections: [],
    tabSize: 2,
    tokenizerId: 'builtin.plaintext',
    width: 800,
    x: 0,
    y: 0,
  }

  const { textInfos } = await EditorText.getVisible(editor, false)

  expect(textInfos).toHaveLength(1)
  const lineInfo = textInfos[0]

  // The line should be split into: "  " (before link), "https://example.com" (link), " more" (after link)
  // Each part is represented as [text, className] pair
  expect(lineInfo.length).toBeGreaterThanOrEqual(4) // At least 2 tokens (text + className pairs)

  // Find the token with Link class
  const linkTokens = []
  for (let i = 1; i < lineInfo.length; i += 2) {
    const className = lineInfo[i]
    if (!className.includes('Link')) {
      continue
    }
    const text = lineInfo[i - 1]
    linkTokens.push({ className, text })
  }

  expect(linkTokens.length).toBeGreaterThan(0)
  expect(linkTokens[0].text).toBe('https://example.com')
})

test("getVisible - decorations that don't align with token boundaries", async () => {
  const editor = {
    averageCharWidth: 9,
    charWidth: 9,
    columnWidth: 9,
    cursorWidth: 2,
    decorations: [
      5, // offset: starts at position 5 within the line
      10, // length: 10 characters
      DecorationType.Link,
      0,
    ],
    deltaX: 0,
    deltaY: 0,
    fontFamily: 'monospace',
    fontSize: 14,
    fontWeight: 400,
    height: 600,
    id: 1,
    invalidStartIndex: 0,
    isMonospaceFont: true,
    languageId: 'plaintext',
    letterSpacing: 0,
    lineCache: [
      {
        state: { state: 1 },
        tokens: [1, 20], // One large token
      },
    ],
    lines: ['some https://ex more'],
    minLineY: 0,
    numberOfVisibleLines: 30,
    rowHeight: 20,
    selections: [],
    tabSize: 2,
    tokenizerId: 'builtin.plaintext',
    width: 800,
    x: 0,
    y: 0,
  }

  const { textInfos } = await EditorText.getVisible(editor, false)

  expect(textInfos).toHaveLength(1)
  const lineInfo = textInfos[0]

  // The token should be split into 3 parts: before link, link part, after link
  expect(lineInfo.length).toBeGreaterThanOrEqual(6) // At least 3 token pairs

  const linkTokens = []
  for (let i = 1; i < lineInfo.length; i += 2) {
    const className = lineInfo[i]
    if (!className.includes('Link')) {
      continue
    }
    const text = lineInfo[i - 1]
    linkTokens.push({ className, text })
  }

  expect(linkTokens.length).toBeGreaterThan(0)
  expect(linkTokens[0].text).toBe('https://ex')
})

test('getVisible - bounds a long multi-token line to the horizontal viewport', async () => {
  const line = '0123456789abcdefghijklmnopqrstuvwxyz'
  const editor = {
    averageCharWidth: 10,
    charWidth: 10,
    columnWidth: 10,
    cursorWidth: 2,
    decorations: [],
    deltaX: 0,
    deltaY: 0,
    fontFamily: 'monospace',
    fontSize: 14,
    fontWeight: 400,
    height: 600,
    horizontalVirtualizationThreshold: 0,
    id: 1,
    invalidStartIndex: 0,
    isMonospaceFont: true,
    languageId: 'plaintext',
    letterSpacing: 0,
    lineCache: [
      {
        state: { state: 1 },
        tokens: [1, 10, 1, 10, 1, 10, 1, 6],
      },
    ],
    lines: [line],
    minLineY: 0,
    numberOfVisibleLines: 30,
    rowHeight: 20,
    selections: [],
    tabSize: 2,
    tokenizerId: 'builtin.plaintext',
    width: 20,
    x: 0,
    y: 0,
  }

  const { textInfos } = await EditorText.getVisible(editor, false)
  const visibleText = textInfos[0].filter((_: string, index: number) => index % 2 === 0).join('')

  expect(visibleText).toBe('012')
  expect(visibleText.length).toBeLessThanOrEqual(3)

  const scrolledEditor = { ...editor, deltaX: 100 }
  const scrolled = await EditorText.getVisible(scrolledEditor, false)
  const scrolledText = scrolled.textInfos[0].filter((_: string, index: number) => index % 2 === 0).join('')
  expect(scrolledText).toBe('abc')
})

test('getVisible - keeps Unicode characters intact at horizontal viewport edges', async () => {
  const line = '0🙂123456'
  const editor = {
    averageCharWidth: 10,
    charWidth: 10,
    decorations: [],
    deltaX: 0,
    height: 100,
    horizontalVirtualizationThreshold: 0,
    id: 1,
    invalidStartIndex: 0,
    languageId: 'plaintext',
    lineCache: [],
    lines: [line],
    minLineY: 0,
    numberOfVisibleLines: 1,
    tabSize: 2,
    tokenizerId: 'builtin.plaintext',
    width: 10,
  }

  const atStart = await EditorText.getVisible(editor, false)
  const startText = atStart.textInfos[0].filter((_: string, index: number) => index % 2 === 0).join('')
  expect(startText).toBe('0🙂')

  const scrolled = await EditorText.getVisible({ ...editor, deltaX: 20 }, false)
  const scrolledText = scrolled.textInfos[0].filter((_: string, index: number) => index % 2 === 0).join('')
  expect(scrolledText.startsWith('🙂')).toBe(true)
  expect(scrolledText.length).toBeLessThanOrEqual(3)
})

test('getVisible - uses expanded tab width when choosing the horizontal render window', async () => {
  const editor = {
    averageCharWidth: 10,
    charWidth: 10,
    decorations: [],
    deltaX: 30,
    height: 100,
    horizontalVirtualizationThreshold: 0,
    id: 1,
    invalidStartIndex: 0,
    languageId: 'plaintext',
    lineCache: [],
    lines: ['a\tbcdefgh'],
    minLineY: 0,
    numberOfVisibleLines: 1,
    tabSize: 2,
    tokenizerId: 'builtin.plaintext',
    width: 10,
  }

  const result = await EditorText.getVisible(editor, false)
  const visibleText = result.textInfos[0].filter((_: string, index: number) => index % 2 === 0).join('')
  expect(visibleText).toBe('bc')
})

test('getVisible - renders a definition link decoration with its dedicated class', async () => {
  const editor = {
    averageCharWidth: 9,
    charWidth: 9,
    columnWidth: 9,
    cursorWidth: 2,
    decorations: [7, 6, DecorationType.DefinitionLink, 0],
    deltaX: 0,
    deltaY: 0,
    fontFamily: 'monospace',
    fontSize: 14,
    fontWeight: 400,
    height: 600,
    id: 1,
    invalidStartIndex: 0,
    isMonospaceFont: true,
    languageId: 'plaintext',
    letterSpacing: 0,
    lineCache: [
      {
        state: { state: 1 },
        tokens: [1, 19],
      },
    ],
    lines: ['before target after'],
    minLineY: 0,
    numberOfVisibleLines: 30,
    rowHeight: 20,
    selections: [],
    tabSize: 2,
    tokenizerId: 'builtin.plaintext',
    width: 800,
    x: 0,
    y: 0,
  }

  const { textInfos } = await EditorText.getVisible(editor, false)

  expect(textInfos[0]).toStrictEqual(['before ', 'Token Unknown', 'target', 'Token Unknown EditorGoToDefinitionLink', ' after', 'Token Unknown'])
})

test('getVisible - renders a rename decoration with its dedicated class', async () => {
  const editor = {
    averageCharWidth: 9,
    charWidth: 9,
    columnWidth: 9,
    cursorWidth: 2,
    decorations: [7, 6, 3, 0],
    deltaX: 0,
    deltaY: 0,
    fontFamily: 'monospace',
    fontSize: 14,
    fontWeight: 400,
    height: 600,
    id: 1,
    invalidStartIndex: 0,
    isMonospaceFont: true,
    languageId: 'plaintext',
    letterSpacing: 0,
    lineCache: [
      {
        state: { state: 1 },
        tokens: [1, 19],
      },
    ],
    lines: ['before target after'],
    minLineY: 0,
    numberOfVisibleLines: 30,
    rowHeight: 20,
    selections: [],
    tabSize: 2,
    tokenizerId: 'builtin.plaintext',
    width: 800,
    x: 0,
    y: 0,
  }

  const { textInfos } = await EditorText.getVisible(editor, false)

  expect(textInfos[0]).toStrictEqual(['before ', 'Token Unknown', 'target', 'Token Unknown R', ' after', 'Token Unknown'])
})

const createHoverUrlEditor = (decorations: readonly number[]) => ({
  averageCharWidth: 9,
  charWidth: 9,
  columnWidth: 9,
  cursorWidth: 2,
  decorations,
  deltaX: 0,
  deltaY: 0,
  fontFamily: 'monospace',
  fontSize: 14,
  fontWeight: 400,
  height: 600,
  id: 1,
  invalidStartIndex: 0,
  isMonospaceFont: true,
  languageId: 'plaintext',
  letterSpacing: 0,
  lineCache: [
    {
      state: { state: 1 },
      tokens: [1, 22],
    },
  ],
  lines: ['see https://github.com here'],
  minLineY: 0,
  numberOfVisibleLines: 30,
  rowHeight: 20,
  selections: [],
  tabSize: 2,
  tokenizerId: 'builtin.plaintext',
  width: 800,
  x: 0,
  y: 0,
})

const texts = (infos: readonly string[]) => infos.filter((_, index) => index % 2 === 0)
const classes = (infos: readonly string[]) => infos.filter((_, index) => index % 2 === 1)

test('getVisible - renders a hovered URL with the definition link class over its permanent link decoration', async () => {
  const { textInfos: hovered } = await EditorText.getVisible(
    createHoverUrlEditor([4, 18, DecorationType.Link, 0, 4, 18, DecorationType.DefinitionLink, 0]),
    false,
  )
  const { textInfos: plain } = await EditorText.getVisible(createHoverUrlEditor([4, 18, DecorationType.Link, 0]), false)

  // textInfos alternates text and class name entries; the URL text is rendered once, with the hover class in place of the link class
  expect(texts(hovered[0]).join('')).toBe('see https://github.com here')
  expect(texts(hovered[0]).join('')).toBe(texts(plain[0]).join(''))
  expect(hovered[0]).toStrictEqual([
    'see ',
    'Token Unknown',
    'https://github.com',
    'Token Unknown EditorGoToDefinitionLink',
    ' here',
    'Token Unknown',
  ])
  expect(classes(plain[0]).some((className) => className.includes('EditorGoToDefinitionLink'))).toBe(false)
  expect(plain[0]).toContain('https://github.com')
})
