import { beforeEach, expect, test } from '@jest/globals'
import * as EditorCommandPosition from '../src/parts/EditorCommand/EditorCommandPosition.ts'

beforeEach(() => {
  Object.defineProperty(globalThis, 'OffscreenCanvas', {
    configurable: true,
    value: class {
      getContext() {
        return {
          measureText: (text: string) => ({
            width: text.length * 10,
          }),
        }
      }
    },
  })
})

test('at - accounts for editor x and deltaX', async () => {
  const editor = {
    charWidth: 10,
    deltaX: 30,
    deltaY: 0,
    differences: [0],
    fontFamily: 'test',
    fontSize: 16,
    fontWeight: 400,
    isMonospaceFont: true,
    letterSpacing: 0,
    lines: ['abcdef'],
    rowHeight: 20,
    tabSize: 2,
    x: 100,
    y: 50,
  }
  const position = await EditorCommandPosition.at(editor, 120, 55)
  expect(position).toStrictEqual({
    columnIndex: 5,
    rowIndex: 0,
  })
})

test('at - accounts for gutter width', async () => {
  const editor = {
    charWidth: 10,
    deltaX: 0,
    deltaY: 0,
    differences: [0],
    fontFamily: 'test',
    fontSize: 16,
    fontWeight: 400,
    gutterWidth: 30,
    isMonospaceFont: true,
    letterSpacing: 0,
    lines: ['abcdef'],
    rowHeight: 20,
    tabSize: 2,
    x: 100,
    y: 50,
  }
  const position = await EditorCommandPosition.at(editor, 131, 55)
  expect(position).toStrictEqual({
    columnIndex: 0,
    rowIndex: 0,
  })
})

test('at - maps a visual row after a folded range to its document row', async () => {
  const editor = {
    charWidth: 10,
    deltaX: 0,
    deltaY: 0,
    differences: [0, 0],
    foldingRanges: [{ end: 3, start: 0 }],
    fontFamily: 'test',
    fontSize: 16,
    fontWeight: 400,
    isMonospaceFont: true,
    letterSpacing: 0,
    lines: ['function run() {', '  first()', '  second()', '}', 'after()'],
    rowHeight: 20,
    tabSize: 2,
    x: 0,
    y: 0,
  }
  const position = await EditorCommandPosition.at(editor, 10, 25)
  expect(position).toStrictEqual({
    columnIndex: 1,
    rowIndex: 4,
  })
})

test('y - accounts for vertical scroll offset', () => {
  const editor = {
    deltaY: 800,
    rowHeight: 20,
    y: 60,
  }

  const position = EditorCommandPosition.y(editor, 44)

  expect(position).toBe(160)
})

test('at - clicking left of the text clamps to the start of the line', async () => {
  const editor = {
    charWidth: 10,
    deltaX: 0,
    deltaY: 0,
    fontFamily: 'test',
    fontSize: 16,
    fontWeight: 400,
    gutterWidth: 30,
    isMonospaceFont: true,
    letterSpacing: 0,
    lines: ['abcdef'],
    rowHeight: 20,
    tabSize: 2,
    x: 100,
    y: 50,
  }
  expect(await EditorCommandPosition.at(editor, 100, 55)).toStrictEqual({ columnIndex: 0, rowIndex: 0 })
})

test('isCodeLensAt - detects the code lens view row above a document row', () => {
  const codeLensRow = -0x1_00_00_00_00 - 1
  const editor = {
    deltaY: 0,
    rowHeight: 20,
    viewLineIndices: [0, codeLensRow, 1, 2],
    y: 50,
  }
  expect(EditorCommandPosition.isCodeLensAt(editor, 55)).toBe(false)
  expect(EditorCommandPosition.isCodeLensAt(editor, 75)).toBe(true)
  expect(EditorCommandPosition.isCodeLensAt(editor, 95)).toBe(false)
  expect(EditorCommandPosition.isCodeLensAt(editor, 10)).toBe(false)
  expect(EditorCommandPosition.isCodeLensAt(editor, 500)).toBe(false)
  expect(EditorCommandPosition.isCodeLensAt({ ...editor, deltaY: 20 }, 55)).toBe(true)
})

test('isCodeLensAt - returns false without synthetic view rows', () => {
  const editor = {
    deltaY: 0,
    rowHeight: 20,
    y: 0,
  }
  expect(EditorCommandPosition.isCodeLensAt(editor, 25)).toBe(false)
})
