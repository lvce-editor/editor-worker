import { expect, test } from '@jest/globals'
import * as EditorCursorCharacterRight from '../src/parts/EditorCommand/EditorCommandCursorCharacterRight.ts'
import * as EditorSelection from '../src/parts/EditorSelection/EditorSelection.ts'

const zeroWidthSpace = '\u{200B}'

for (const [lines, row, column] of [
  [[''], 0, 0],
  [['last'], 0, 4],
  [['first', ''], 1, 0],
] as const) {
  test(`editorCursorCharacterRight stays at EOF (${JSON.stringify(lines)})`, () => {
    const selections = EditorSelection.fromRange(row, column, row, column)
    const editor = { lineCache: [], lines, primarySelectionIndex: 0, selections }
    expect(EditorCursorCharacterRight.cursorCharacterRight(editor)).toMatchObject({ selections })
  })
}

test('editorCursorCharacterRight', () => {
  const editor = {
    lineCache: [],
    lines: ['a'],
    primarySelectionIndex: 0,
    selections: EditorSelection.fromRange(0, 0, 0, 0),
  }
  expect(EditorCursorCharacterRight.cursorCharacterRight(editor)).toMatchObject({
    selections: EditorSelection.fromRange(0, 1, 0, 1),
  })
})

test('editorCursorCharacterRight - with selection', () => {
  const editor = {
    lineCache: [],
    lines: ['abc'],
    primarySelectionIndex: 0,
    selections: EditorSelection.fromRange(0, 0, 0, 1),
  }
  expect(EditorCursorCharacterRight.cursorCharacterRight(editor)).toMatchObject({
    selections: EditorSelection.fromRange(0, 1, 0, 1),
  })
})

test('editorCursorCharacterRight - at end of line', () => {
  const editor = {
    lineCache: [],
    lines: ['line 1', 'line 2'],
    primarySelectionIndex: 0,
    selections: EditorSelection.fromRange(0, 6, 0, 6),
  }
  expect(EditorCursorCharacterRight.cursorCharacterRight(editor)).toMatchObject({
    selections: EditorSelection.fromRange(1, 0, 1, 0),
  })
})

test('editorCursorCharacterRight - at end of multiple lines', () => {
  const editor = {
    lineCache: [],
    lines: ['line 1', 'line 2', 'line 3'],
    primarySelectionIndex: 0,
    selections: EditorSelection.fromRange(1, 6, 1, 6),
  }
  expect(EditorCursorCharacterRight.cursorCharacterRight(editor)).toMatchObject({
    selections: EditorSelection.fromRange(2, 0, 2, 0),
  })
})

test('editorCursorCharacterRight - skips CRLF line ending', () => {
  const editor = {
    lineCache: [],
    lines: ['first\r', 'second\r', ''],
    primarySelectionIndex: 0,
    selections: EditorSelection.fromRange(0, 5, 0, 5),
  }
  expect(EditorCursorCharacterRight.cursorCharacterRight(editor)).toMatchObject({
    selections: EditorSelection.fromRange(1, 0, 1, 0),
  })
})

test('editorCursorCharacterRight - emoji - 👮🏽‍♀️', () => {
  const editor = {
    lineCache: [],
    lines: ['👮🏽‍♀️'],
    primarySelectionIndex: 0,
    selections: EditorSelection.fromRange(0, 0, 0, 0),
  }
  expect(EditorCursorCharacterRight.cursorCharacterRight(editor)).toMatchObject({
    selections: EditorSelection.fromRange(0, 7, 0, 7),
  })
})

test('editorCursorCharacterRight - unicode - zero width space', () => {
  const editor = {
    lineCache: [],
    lines: [zeroWidthSpace],
    primarySelectionIndex: 0,
    selections: EditorSelection.fromRange(0, 0, 0, 0),
  }
  expect(EditorCursorCharacterRight.cursorCharacterRight(editor)).toMatchObject({
    selections: EditorSelection.fromRange(0, 1, 0, 1),
  })
})
