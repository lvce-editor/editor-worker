import { expect, test } from '@jest/globals'
import * as EditOrigin from '../src/parts/EditOrigin/EditOrigin.ts'
import * as SnippetTabStops from '../src/parts/SnippetTabStops/SnippetTabStops.ts'

const ranges = [
  { endOffset: 5, startOffset: 4 },
  { endOffset: 8, startOffset: 7 },
  { endOffset: 9, startOffset: 9 },
]
const lines = ['add(a, b)']

const createEditor = (selections: readonly number[] = [0, 4, 0, 5]) => ({
  lines,
  selections: new Uint32Array(selections),
  snippetTabStops: SnippetTabStops.create(lines, ranges),
})

const createChange = (startColumn: number, endColumn: number, inserted: string, origin: string = EditOrigin.EditorType) => ({
  deleted: [lines[0].slice(startColumn, endColumn)],
  end: { columnIndex: endColumn, rowIndex: 0 },
  inserted: [inserted],
  origin,
  start: { columnIndex: startColumn, rowIndex: 0 },
})

test('create - needs a stop after the active one', () => {
  expect(SnippetTabStops.create(lines, ranges.slice(0, 1))).toBeUndefined()
})

test('updateAfterEdit - typing over the default text moves the stops behind it', () => {
  const newLines = ['add(value, b)']
  expect(SnippetTabStops.updateAfterEdit(createEditor(), [createChange(4, 5, 'value')], newLines)).toStrictEqual({
    active: { endOffset: 9, startOffset: 4 },
    lines: newLines,
    remaining: [
      { endOffset: 12, startOffset: 11 },
      { endOffset: 13, startOffset: 13 },
    ],
  })
})

test('updateAfterEdit - deleting the default text', () => {
  const newLines = ['add(, b)']
  expect(SnippetTabStops.updateAfterEdit(createEditor(), [createChange(4, 5, '', EditOrigin.DeleteLeft)], newLines)).toStrictEqual({
    active: { endOffset: 4, startOffset: 4 },
    lines: newLines,
    remaining: [
      { endOffset: 7, startOffset: 6 },
      { endOffset: 8, startOffset: 8 },
    ],
  })
})

test('updateAfterEdit - stops in front of the active one do not move', () => {
  const editor = { ...createEditor(), snippetTabStops: SnippetTabStops.create(lines, [ranges[1], ranges[0]]) }
  expect(SnippetTabStops.updateAfterEdit(editor, [createChange(7, 8, 'value')], ['add(a, value)'])?.remaining).toStrictEqual([ranges[0]])
})

test.each([
  ['outside of the active stop', createChange(7, 8, 'x')],
  ['deleting in front of the active stop', createChange(3, 4, '', EditOrigin.DeleteLeft)],
  ['other kinds of edits', createChange(4, 5, 'x', EditOrigin.Format)],
])('updateAfterEdit - ends the snippet: %s', (_name, change) => {
  expect(SnippetTabStops.updateAfterEdit(createEditor(), [change], ['x'])).toBeUndefined()
})

test('getNext - selects the next default text', () => {
  expect(SnippetTabStops.getNext(createEditor())).toStrictEqual({
    selections: new Uint32Array([0, 7, 0, 8]),
    snippetTabStops: SnippetTabStops.create(lines, ranges.slice(1)),
  })
})

test('getNext - the last stop ends the snippet', () => {
  const editor = { ...createEditor([0, 7, 0, 8]), snippetTabStops: SnippetTabStops.create(lines, ranges.slice(1)) }
  expect(SnippetTabStops.getNext(editor)).toStrictEqual({ selections: new Uint32Array([0, 9, 0, 9]), snippetTabStops: undefined })
})

test.each([
  ['the cursor is outside of the active stop', createEditor([0, 1, 0, 1])],
  ['there are several cursors', createEditor([0, 4, 0, 5, 0, 7, 0, 7])],
  ['the document was replaced', { ...createEditor(), lines: ['add(a, b)'] }],
  ['there is no snippet', { lines, selections: new Uint32Array([0, 4, 0, 5]) }],
])('getNext - no next stop when %s', (_name, editor) => {
  expect(SnippetTabStops.getNext(editor)).toBeUndefined()
})
