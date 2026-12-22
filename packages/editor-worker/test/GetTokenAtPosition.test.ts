import { expect, test } from '@jest/globals'
import * as GetTokenAtPosition from '../src/parts/GetTokenAtPosition/GetTokenAtPosition.ts'

const tokenMap = {
  1: 'Keyword',
  2: 'Whitespace',
  3: 'Identifier',
}

// "const x" -> Keyword(0-5), Whitespace(5-6), Identifier(6-7)
const line = 'const x'
const tokens = [1, 5, 2, 1, 3, 1]

test('returns the token at the start of its range', () => {
  expect(GetTokenAtPosition.getTokenAtPosition(line, tokens, 0, tokenMap)).toStrictEqual({
    endColumn: 5,
    startColumn: 0,
    text: 'const',
    typeName: 'Keyword',
  })
})

test('returns the token in the middle of its range', () => {
  expect(GetTokenAtPosition.getTokenAtPosition(line, tokens, 2, tokenMap)).toStrictEqual({
    endColumn: 5,
    startColumn: 0,
    text: 'const',
    typeName: 'Keyword',
  })
})

test('a column on the boundary between tokens returns the token to its right', () => {
  expect(GetTokenAtPosition.getTokenAtPosition(line, tokens, 5, tokenMap)).toStrictEqual({
    endColumn: 6,
    startColumn: 5,
    text: ' ',
    typeName: 'Whitespace',
  })
})

test('a column at the end of the line returns the token before it', () => {
  expect(GetTokenAtPosition.getTokenAtPosition(line, tokens, 7, tokenMap)).toStrictEqual({
    endColumn: 7,
    startColumn: 6,
    text: 'x',
    typeName: 'Identifier',
  })
})

test('a column past the end of the line returns undefined', () => {
  expect(GetTokenAtPosition.getTokenAtPosition(line, tokens, 8, tokenMap)).toBeUndefined()
})

test('a negative column returns undefined', () => {
  expect(GetTokenAtPosition.getTokenAtPosition(line, tokens, -1, tokenMap)).toBeUndefined()
})

test('an empty line returns undefined', () => {
  expect(GetTokenAtPosition.getTokenAtPosition('', [0, 0], 0, tokenMap)).toBeUndefined()
})

test('an unknown token type is reported as Unknown', () => {
  expect(GetTokenAtPosition.getTokenAtPosition('abc', [99, 3], 1, tokenMap)).toStrictEqual({
    endColumn: 3,
    startColumn: 0,
    text: 'abc',
    typeName: 'Unknown',
  })
})

test('token arrays that do not cover the column return undefined', () => {
  expect(GetTokenAtPosition.getTokenAtPosition('abc', [1, 1], 2, tokenMap)).toBeUndefined()
})
