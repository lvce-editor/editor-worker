import { expect, test } from '@jest/globals'
import * as DecorationType from '../src/parts/DecorationType/DecorationType.ts'
import * as LinkDetection from '../src/parts/LinkDetection/LinkDetection.ts'

test('detects simple http URL', () => {
  const links = LinkDetection.detectLinks('Check out https://example.com for more')
  expect(links).toStrictEqual([{ length: 19, start: 10 }])
})

test('detects https URL', () => {
  const links = LinkDetection.detectLinks('Visit https://github.com today')
  expect(links).toStrictEqual([{ length: 18, start: 6 }])
})

test('detects ftp URL', () => {
  const links = LinkDetection.detectLinks('Download from ftp://files.example.com here')
  expect(links).toStrictEqual([{ length: 23, start: 14 }])
})

test('detects URL with path', () => {
  const links = LinkDetection.detectLinks('See https://example.com/path/to/page')
  expect(links).toStrictEqual([{ length: 32, start: 4 }])
})

test('detects URL with query string', () => {
  const links = LinkDetection.detectLinks('Visit https://example.com/search?q=test')
  expect(links).toStrictEqual([{ length: 33, start: 6 }])
})

test('detects www URL without scheme', () => {
  const links = LinkDetection.detectLinks('Go to www.example.com for info')
  expect(links).toStrictEqual([{ length: 15, start: 6 }])
})

test('detects multiple URLs', () => {
  const links = LinkDetection.detectLinks('Check https://example.com and https://test.org')
  expect(links).toStrictEqual([
    { length: 19, start: 6 },
    { length: 16, start: 30 },
  ])
})

test.each([
  { description: 'does not detect plain domain without www or scheme', text: 'example.com is not a link' },
  { description: 'detects no links in plain text', text: 'This is just plain text with no links' },
  { description: 'handles empty string', text: '' },
] as const)('$description', ({ text }) => {
  expect(LinkDetection.detectLinks(text)).toStrictEqual([])
})

test.each(['return `file:///${encodeFilePath(normalizedPath)}`', 'return `file://${encodeFilePath(path)}`', 'const url = `https://${host}/path`'])(
  'does not detect links in dynamic JavaScript template strings',
  (text) => {
    const links = LinkDetection.detectLinks(text)
    expect(links).toStrictEqual([])
  },
)

test('detects ftps URL', () => {
  const links = LinkDetection.detectLinks('Secure: ftps://secure.example.com/file')
  expect(links).toStrictEqual([{ length: 30, start: 8 }])
})

test('handles URL at start of line', () => {
  const links = LinkDetection.detectLinks('https://example.com/page is interesting')
  expect(links).toStrictEqual([{ length: 24, start: 0 }])
})

test('handles URL at end of line', () => {
  const links = LinkDetection.detectLinks('Visit my site at https://example.com')
  expect(links).toStrictEqual([{ length: 19, start: 17 }])
})

test('handles markdown inline link followed by period', () => {
  const url = 'https://github.com/lvce-editor/lvce-editor'
  const links = LinkDetection.detectLinks(`[Lvce Editor](${url}).`)
  expect(links).toStrictEqual([{ length: url.length, start: 14 }])
})

test('preserves balanced parentheses inside URL', () => {
  const url = 'https://example.com/path(foo)'
  const links = LinkDetection.detectLinks(`See ${url}.`)
  expect(links).toStrictEqual([{ length: url.length, start: 4 }])
})

test('detects URL with subdomain', () => {
  const links = LinkDetection.detectLinks('Check https://api.github.com/repos')
  expect(links).toStrictEqual([{ length: 28, start: 6 }])
})

test('detects URL with hyphenated domain', () => {
  const links = LinkDetection.detectLinks('Visit https://my-awesome-site.com here')
  expect(links).toStrictEqual([{ length: 27, start: 6 }])
})

test('detectAllLinksAsDecorations returns empty for editor with no links', () => {
  const editor = {
    lines: ['Hello world', 'This is plain text'],
  }
  const decorations = LinkDetection.detectAllLinksAsDecorations(editor)
  expect(decorations).toStrictEqual([])
})

test('detectAllLinksAsDecorations finds links in editor', () => {
  const editor = {
    lines: ['Visit https://example.com', 'See https://test.org today'],
  }
  const decorations = LinkDetection.detectAllLinksAsDecorations(editor)
  // First line: link at offset 6, length 19
  // Second line: offset is (25 + 1) = 26, link starts at position 4, so offset 30, length 16
  expect(decorations).toStrictEqual([
    6,
    19,
    1,
    0, // offset, length, DecorationType.Link, modifiers
    30,
    16,
    1,
    0,
  ])
})

test('detectAllLinksAsDecorations handles multiple links per line', () => {
  const editor = {
    lines: ['Check https://example.com and https://test.org'],
  }
  const decorations = LinkDetection.detectAllLinksAsDecorations(editor)
  expect(decorations).toStrictEqual([
    6,
    19,
    1,
    0, // first link
    30,
    16,
    1,
    0, // second link
  ])
})

test('handles URL in JSON with trailing double quote', () => {
  const links = LinkDetection.detectLinks('"resolved": "https://registry.npmjs.org/@babel/code-frame/-/code-frame-7.28.6.tgz",')
  expect(links).toStrictEqual([{ length: 68, start: 13 }])
  // The URL should not include the trailing quote
  const url = '"resolved": "https://registry.npmjs.org/@babel/code-frame/-/code-frame-7.28.6.tgz",'.slice(13, 13 + 68)
  expect(url).toBe('https://registry.npmjs.org/@babel/code-frame/-/code-frame-7.28.6.tgz')
})

test('handles URL in JSON with trailing single quote', () => {
  const links = LinkDetection.detectLinks("'url': 'https://example.com/package-1.0.0.tar.gz',")
  expect(links).toStrictEqual([{ length: 40, start: 8 }])
  const url = "'url': 'https://example.com/package-1.0.0.tar.gz',".slice(8, 8 + 40)
  expect(url).toBe('https://example.com/package-1.0.0.tar.gz')
})

test('getLinkRangeAtOffset - returns the link range at its start, middle and excludes its end', () => {
  // 'see "https://github.com" x' -> URL starts at offset 5 and has length 18
  const lines = ['see "https://github.com" x']
  const editor = { decorations: LinkDetection.detectAllLinksAsDecorations({ largeFile: false, lines }), lines }
  expect(LinkDetection.getLinkRangeAtOffset(editor, 5)).toStrictEqual({ length: 18, offset: 5 })
  expect(LinkDetection.getLinkRangeAtOffset(editor, 14)).toStrictEqual({ length: 18, offset: 5 })
  expect(LinkDetection.getLinkRangeAtOffset(editor, 23)).toBeUndefined()
  expect(LinkDetection.getLinkRangeAtOffset(editor, 4)).toBeUndefined()
})

test('getLinkRangeAtOffset - finds a URL inside a longer token and distinguishes multiple URLs on one line', () => {
  const lines = ['token(https://a.dev/x) and https://b.dev/y']
  const editor = { decorations: LinkDetection.detectAllLinksAsDecorations({ largeFile: false, lines }), lines }
  const firstStart = lines[0].indexOf('https://a.dev/x')
  const secondStart = lines[0].indexOf('https://b.dev/y')
  expect(LinkDetection.getLinkRangeAtOffset(editor, firstStart + 4)).toStrictEqual({ length: 15, offset: firstStart })
  expect(LinkDetection.getLinkRangeAtOffset(editor, secondStart)).toStrictEqual({ length: 15, offset: secondStart })
  expect(LinkDetection.getLinkRangeAtOffset(editor, 0)).toBeUndefined()
})

test('getUrlAtOffset - returns the URL text through the shared link range', () => {
  const lines = ['x "https://github.com" y']
  const editor = { decorations: LinkDetection.detectAllLinksAsDecorations({ largeFile: false, lines }), lines }
  expect(LinkDetection.getUrlAtOffset(editor, 3)).toBe('https://github.com')
  expect(LinkDetection.getUrlAtOffset(editor, 21)).toBeUndefined()
})

test('getLinkRangeAtOffset - ignores definition link decorations', () => {
  const lines = ['https://github.com']
  const editor = { decorations: [0, 18, DecorationType.DefinitionLink, 0], lines }
  expect(LinkDetection.getLinkRangeAtOffset(editor, 3)).toBeUndefined()
})
