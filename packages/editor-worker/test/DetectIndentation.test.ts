import { expect, test } from '@jest/globals'
import { applyDetectedIndentation, detectIndentation } from '../src/parts/DetectIndentation/DetectIndentation.ts'

test('detectIndentation detects two space indentation', () => {
  expect(detectIndentation(['function a() {', '  return 1', '}', 'function b() {', '  if (x) {', '    return 2', '  }', '}'])).toStrictEqual({
    insertSpaces: true,
    tabSize: 2,
  })
})

test('detectIndentation detects four space indentation from a single indented line', () => {
  expect(detectIndentation(['def main():', '    return 1'])).toStrictEqual({ insertSpaces: true, tabSize: 4 })
})

test('detectIndentation detects tab indentation and keeps the configured tab size', () => {
  expect(detectIndentation(['int main() {', '\treturn 1;', '}'])).toStrictEqual({ insertSpaces: false })
})

test('detectIndentation uses the most common indentation in mixed content', () => {
  expect(detectIndentation(['class A {', '    a() {', '        return 1', '    }', '', '    b() {', '        return 2', '    }', '}'])).toStrictEqual(
    {
      insertSpaces: true,
      tabSize: 4,
    },
  )
})

test('detectIndentation ignores blank lines', () => {
  expect(detectIndentation(['if (x) {', '', ' '.repeat(4), '    y()', '', '}'])).toStrictEqual({ insertSpaces: true, tabSize: 4 })
})

test('detectIndentation ignores one space comment alignment', () => {
  expect(detectIndentation(['/**', ' * Adds numbers', ' */', 'function add() {', '  return 1', '}'])).toStrictEqual({
    insertSpaces: true,
    tabSize: 2,
  })
})

test('detectIndentation returns undefined for unindented content', () => {
  expect(detectIndentation(['a', 'b', ''])).toBeUndefined()
})

test('detectIndentation returns undefined for empty content', () => {
  expect(detectIndentation([''])).toBeUndefined()
})

test('applyDetectedIndentation uses preferences when nothing was detected', () => {
  const preferences = { insertSpaces: true, tabSize: 2, wordWrap: false }
  expect(applyDetectedIndentation(preferences, undefined)).toBe(preferences)
})

test('applyDetectedIndentation prefers detected values', () => {
  expect(applyDetectedIndentation({ insertSpaces: true, tabSize: 2 }, { insertSpaces: true, tabSize: 4 })).toStrictEqual({
    insertSpaces: true,
    tabSize: 4,
  })
})

test('applyDetectedIndentation falls back to preferences for undecided values', () => {
  expect(applyDetectedIndentation({ insertSpaces: true, tabSize: 2 }, { insertSpaces: false })).toStrictEqual({ insertSpaces: false, tabSize: 2 })
  expect(applyDetectedIndentation({ insertSpaces: true, tabSize: 2 }, { insertSpaces: true })).toStrictEqual({ insertSpaces: true, tabSize: 2 })
})
