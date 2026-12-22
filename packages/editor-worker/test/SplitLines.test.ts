import { expect, test } from '@jest/globals'
import * as SplitLines from '../src/parts/SplitLines/SplitLines.ts'

test('splitLines - undefined', () => {
  expect(SplitLines.splitLines(undefined)).toStrictEqual([''])
})

test('splitLines - empty string', () => {
  expect(SplitLines.splitLines('')).toStrictEqual([''])
})

test('splitLines - single line', () => {
  expect(SplitLines.splitLines('abc')).toStrictEqual(['abc'])
})
