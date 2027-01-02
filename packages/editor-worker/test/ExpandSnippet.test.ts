import { expect, test } from '@jest/globals'
import { expandSnippet } from '../src/parts/ExpandSnippet/ExpandSnippet.ts'

test('expandSnippet - without tab stops', () => {
  expect(expandSnippet('add')).toStrictEqual({ tabStops: [], text: 'add' })
})

test('expandSnippet - orders tab stops and visits $0 last', () => {
  expect(expandSnippet('$0a${2:b}c$1')).toStrictEqual({
    tabStops: [
      { endOffset: 3, startOffset: 3 },
      { endOffset: 2, startOffset: 1 },
      { endOffset: 0, startOffset: 0 },
    ],
    text: 'abc',
  })
})

test('expandSnippet - only $0', () => {
  expect(expandSnippet('add($0)')).toStrictEqual({ tabStops: [{ endOffset: 4, startOffset: 4 }], text: 'add()' })
})

test('expandSnippet - visits the end last when there is no $0', () => {
  expect(expandSnippet('add(${1:a})')).toStrictEqual({
    tabStops: [
      { endOffset: 5, startOffset: 4 },
      { endOffset: 6, startOffset: 6 },
    ],
    text: 'add(a)',
  })
})

test('expandSnippet - does not visit the end twice', () => {
  expect(expandSnippet('return $1')).toStrictEqual({ tabStops: [{ endOffset: 7, startOffset: 7 }], text: 'return ' })
})
