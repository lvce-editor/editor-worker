import { expect, test } from '@jest/globals'
import { getReplacementChanges } from '../src/parts/GetReplacementChanges/GetReplacementChanges.ts'
import * as TextDocument from '../src/parts/TextDocument/TextDocument.ts'

test('returns no changes for equal text', () => {
  expect(getReplacementChanges(['a', 'b'], ['a', 'b'])).toStrictEqual([])
})

test('only replaces the lines that are different', () => {
  expect(getReplacementChanges(['a', 'old', 'c'], ['a', 'new', 'line', 'c'])).toStrictEqual([
    {
      deleted: ['old'],
      end: { columnIndex: 3, rowIndex: 1 },
      inserted: ['new', 'line'],
      origin: 'unknown',
      start: { columnIndex: 0, rowIndex: 1 },
    },
  ])
})

test('transforms every combination of short texts', () => {
  const texts: string[][] = []
  const words = ['', 'a', 'b']
  for (const first of words) {
    texts.push([first])
    for (const second of words) {
      texts.push([first, second])
      for (const third of words) {
        texts.push([first, second, third])
      }
    }
  }
  for (const oldLines of texts) {
    for (const newLines of texts) {
      const changes = getReplacementChanges(oldLines, newLines)
      expect(TextDocument.applyEdits({ lines: oldLines, numberOfVisibleLines: 10 }, changes)).toStrictEqual(newLines)
    }
  }
})
