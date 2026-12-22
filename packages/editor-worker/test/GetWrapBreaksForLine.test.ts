import { expect, test } from '@jest/globals'
import { getWrapBreaksForLine } from '../src/parts/GetWrapBreaksForLine/GetWrapBreaksForLine.ts'

const tabSize = 4

const measure = (text: string): number => {
  let width = 0
  for (const character of text) {
    width += character === '\t' ? tabSize : /[\u{3000}-\u{9FFF}\u{FF00}-\u{FFEF}]/u.test(character) ? 2 : 1
  }
  return width
}

const getRows = (line: string, width: number): readonly string[] => {
  const breaks = getWrapBreaksForLine(line, width, measure)
  return [0, ...breaks].map((start, index) => line.slice(start, breaks[index]))
}

test('does not wrap an empty line', () => {
  expect(getWrapBreaksForLine('', 10, measure)).toStrictEqual([])
})

test('does not wrap a line that fits exactly', () => {
  expect(getWrapBreaksForLine('0123456789', 10, measure)).toStrictEqual([])
})

test('wraps before words', () => {
  expect(getRows('hello big world', 10)).toStrictEqual(['hello big ', 'world'])
})

test('keeps the space after a word that fills the row', () => {
  expect(getRows('0123456789 abc', 10)).toStrictEqual(['0123456789 ', 'abc'])
})

test('splits words that are wider than a row', () => {
  expect(getRows('a 0123456789abcdefghijXYZ b', 10)).toStrictEqual(['a ', '0123456789', 'abcdefghij', 'XYZ b'])
})

test('does not split a word that fits into a row of its own', () => {
  expect(getRows(`${' '.repeat(6)}word123`, 10)).toStrictEqual([' '.repeat(6), 'word123'])
})

test('splits long whitespace', () => {
  expect(getRows(' '.repeat(25), 10)).toStrictEqual([' '.repeat(11), ' '.repeat(11), ' '.repeat(3)])
})

test('uses the width of tabs', () => {
  expect(getRows('\t\tab cd', 10)).toStrictEqual(['\t\tab ', 'cd'])
})

test('wraps between wide characters', () => {
  expect(getRows('漢字漢字漢字', 5)).toStrictEqual(['漢字', '漢字', '漢字'])
})

test('keeps closing punctuation with the previous wide character', () => {
  expect(getRows('漢字漢。字', 6)).toStrictEqual(['漢字', '漢。字'])
})

test('does not split grapheme clusters', () => {
  const family = '👨‍👩‍👧'
  const measureCluster = (text: string): number => text.split(family).length - 1 + text.replaceAll(family, '').length
  expect(getWrapBreaksForLine(family.repeat(3), 2, measureCluster)).toStrictEqual([family.length * 2])
})

test('rows contain the whole line', () => {
  const line = '\tconst value = 漢字(argumentNumberOne,   "some text")  // done'
  expect(getRows(line, 12).join('')).toBe(line)
})
