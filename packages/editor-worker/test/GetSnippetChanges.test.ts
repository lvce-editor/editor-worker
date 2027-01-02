import { expect, test } from '@jest/globals'
import * as GetSnippetChanges from '../src/parts/GetSnippetChanges/GetSnippetChanges.ts'

test.each([
  { abbreviation: 'link', column: 33, inserted: '<link rel="stylesheet" href="$0">' },
  { abbreviation: 'h1', column: 8, inserted: '<h1>$0</h1>' },
  { abbreviation: 'br', column: 8, inserted: '<br>$0' },
  { abbreviation: 'div', column: 4, inserted: '$0<div></div>' },
])('places the cursor at the placeholder for $abbreviation', ({ abbreviation, column, inserted }) => {
  const lines = ['<head>', `    ${abbreviation}`, '</head>']
  const endColumn = 4 + abbreviation.length
  const result = GetSnippetChanges.getSnippetChanges(lines, new Uint32Array([1, endColumn, 1, endColumn]), {
    deleted: abbreviation.length,
    inserted,
  })
  expect(result.selectionChanges).toStrictEqual(new Uint32Array([1, column, 1, column]))
  expect(result.changes).toStrictEqual([
    expect.objectContaining({
      end: { columnIndex: endColumn, rowIndex: 1 },
      inserted: [inserted.replace('$0', '')],
      start: { columnIndex: 4, rowIndex: 1 },
    }),
  ])
})

test('places a multiline placeholder after applied indentation', () => {
  const lines = ['first', '  <head>', '  !', '  </head>']
  const result = GetSnippetChanges.getSnippetChanges(lines, new Uint32Array([2, 3, 2, 3]), {
    deleted: 1,
    inserted: '<body>\n  <section>$0</section>\n</body>',
  })
  expect(result.selectionChanges).toStrictEqual(new Uint32Array([3, 13, 3, 13]))
  expect(result.changes).toStrictEqual([
    expect.objectContaining({
      end: { columnIndex: 3, rowIndex: 2 },
      inserted: ['<body>', '    <section></section>', '  </body>'],
      start: { columnIndex: 2, rowIndex: 2 },
    }),
  ])
})

test('keeps the existing end position for multiline snippets without a placeholder', () => {
  const lines = ['  !']
  const result = GetSnippetChanges.getSnippetChanges(lines, new Uint32Array([0, 3, 0, 3]), {
    deleted: 1,
    inserted: '<html>\n</html>',
  })
  expect(result.selectionChanges).toStrictEqual(new Uint32Array([1, 10, 1, 10]))
  expect(result.changes[0].inserted).toStrictEqual(['<html>', '  </html>'])
})

test('removes numbered placeholders and reports ordered tab stops', () => {
  const result = GetSnippetChanges.getSnippetChanges(['input'], new Uint32Array([0, 5, 0, 5]), {
    deleted: 5,
    inserted: '<input type="$0">$1',
  })
  expect(result.changes[0].inserted).toStrictEqual(['<input type="">'])
  expect(result.selectionChanges).toStrictEqual(new Uint32Array([0, 13, 0, 13]))
  expect(result.tabStops).toStrictEqual([
    { columnIndex: 13, index: 0, length: 0, rowIndex: 0 },
    { columnIndex: 15, index: 1, length: 0, rowIndex: 0 },
  ])
})

test('keeps numbered placeholder positions after multiline indentation', () => {
  const result = GetSnippetChanges.getSnippetChanges(['  !'], new Uint32Array([0, 3, 0, 3]), {
    deleted: 1,
    inserted: '<main>\n<section>$1</section>\n$0',
  })
  expect(result.changes[0].inserted).toStrictEqual(['<main>', '  <section></section>', '  '])
  expect(result.tabStops).toStrictEqual([
    { columnIndex: 11, index: 1, length: 0, rowIndex: 1 },
    { columnIndex: 2, index: 0, length: 0, rowIndex: 2 },
  ])
})

test('selects the default text of the first placeholder', () => {
  const result = GetSnippetChanges.getSnippetChanges(['a'], new Uint32Array([0, 1, 0, 1]), {
    deleted: 1,
    inserted: '<a href="${1:url}">${2:text}</a>',
  })
  expect(result.changes[0].inserted).toStrictEqual(['<a href="url">text</a>'])
  expect(result.selectionChanges).toStrictEqual(new Uint32Array([0, 9, 0, 12]))
  expect(result.tabStops).toStrictEqual([
    { columnIndex: 9, index: 1, length: 3, rowIndex: 0 },
    { columnIndex: 14, index: 2, length: 4, rowIndex: 0 },
  ])
})
