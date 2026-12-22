import { expect, test } from '@jest/globals'
import { combineWhitespaceTokens } from '../src/parts/CombineWhitespaceTokens/CombineWhitespaceTokens.ts'

test('combines consecutive spaces and tabs while preserving text and preceding token class', () => {
  const tokens = Object.freeze(['const', 'Token Keyword', ' ', 'Token Whitespace', '\t', 'Token Whitespace', 'x', 'Token Variable'])
  expect(combineWhitespaceTokens(tokens)).toStrictEqual(['const \t', 'Token Keyword', 'x', 'Token Variable'])
})

test('preserves leading whitespace and whitespace-only lines', () => {
  expect(combineWhitespaceTokens(['  ', 'Token Whitespace', 'x', 'Token Variable', ' ', 'Token Whitespace'])).toStrictEqual([
    '  ',
    'Token Whitespace',
    'x ',
    'Token Variable',
  ])
  expect(combineWhitespaceTokens(['\t ', 'Token Whitespace'])).toStrictEqual(['\t ', 'Token Whitespace'])
  expect(combineWhitespaceTokens([])).toStrictEqual([])
})

test('does not combine tokens containing visible characters or line breaks', () => {
  const tokens = ['x', 'Token Variable', ' y', 'Token String', '\n', 'Token Whitespace']
  expect(combineWhitespaceTokens(tokens)).toStrictEqual(tokens)
  expect(combineWhitespaceTokens(tokens)).toBe(tokens)
})

test('preserves decoration boundaries on both sides of whitespace', () => {
  const tokens = ['alpha', 'Token Variable R', ' ', 'Token Whitespace', '=', 'Token Operator', ' ', 'Token Whitespace R']
  expect(combineWhitespaceTokens(tokens)).toStrictEqual(tokens)
})
