import { expect, test } from '@jest/globals'
import { parseSnippet } from '../src/parts/ParseSnippet/ParseSnippet.ts'

test('parseSnippet - numbered tab stops', () => {
  expect(parseSnippet('a$1b${2}c$10')).toStrictEqual({
    tabStops: [
      { endOffset: 1, index: 1, startOffset: 1 },
      { endOffset: 2, index: 2, startOffset: 2 },
      { endOffset: 3, index: 10, startOffset: 3 },
    ],
    text: 'abc',
  })
})

test('parseSnippet - default text', () => {
  expect(parseSnippet('add(${1:first}, ${2:second})')).toStrictEqual({
    tabStops: [
      { endOffset: 9, index: 1, startOffset: 4 },
      { endOffset: 17, index: 2, startOffset: 11 },
    ],
    text: 'add(first, second)',
  })
})

test('parseSnippet - nested placeholders only contribute their text', () => {
  expect(parseSnippet('${1:a(${2:b})}$3')).toStrictEqual({
    tabStops: [
      { endOffset: 4, index: 1, startOffset: 0 },
      { endOffset: 4, index: 3, startOffset: 4 },
    ],
    text: 'a(b)',
  })
})

test.each([
  [String.raw`\$1`, '$1'],
  [String.raw`\${1:a}`, '${1:a}'],
  [String.raw`a\\b`, String.raw`a\b`],
  [String.raw`a\nb`, String.raw`a\nb`],
  ['$', '$'],
  ['$name ${name} ${1|a,b|}', '$name ${name} ${1|a,b|}'],
  ['{ a }', '{ a }'],
  ['${1:a', '${1:a'],
  ['${1:a${2:b', '${1:a${2:b'],
  ['', ''],
])('parseSnippet - text %s', (snippet, text) => {
  expect(parseSnippet(snippet)).toStrictEqual({ tabStops: [], text })
})

test('parseSnippet - escaped brace in default text', () => {
  expect(parseSnippet(String.raw`\${1:{ a \}}`.slice(1))).toStrictEqual({
    tabStops: [{ endOffset: 5, index: 1, startOffset: 0 }],
    text: '{ a }',
  })
})

test('parseSnippet - many unclosed placeholders', () => {
  const snippet = '${1:'.repeat(2000)
  expect(parseSnippet(snippet).text).toBe(snippet)
})
