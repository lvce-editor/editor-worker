import { expect, test } from '@jest/globals'
import * as ScrollBarFunctions from '../src/parts/ScrollBarFunctions/ScrollBarFunctions.ts'

test('getScrollBarY - returns zero for no scroll range', () => {
  expect(ScrollBarFunctions.getScrollBarY(0, 0, 40, 0)).toBe(0)
})

test.each([
  { expected: { handleOffset: 1, percent: 0 }, position: 'top', relativeY: 1 },
  { expected: { handleOffset: 10, percent: 0.125 }, position: 'middle', relativeY: 20 },
  { expected: { handleOffset: 11, percent: 1 }, position: 'bottom', relativeY: 91 },
] as const)('getNewDeltaPercent - clicked at $position', ({ expected, relativeY }) => {
  expect(ScrollBarFunctions.getNewDeltaPercent(100, 20, relativeY)).toStrictEqual(expected)
})
