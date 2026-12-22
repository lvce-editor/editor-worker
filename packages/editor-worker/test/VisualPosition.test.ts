import { expect, test } from '@jest/globals'
import * as EditorFolding from '../src/parts/EditorFolding/EditorFolding.ts'
import * as VisualPosition from '../src/parts/VisualPosition/VisualPosition.ts'

// 10 columns are available
const createEditor = (lines: readonly string[], { foldingRanges = [], ...overrides }: any = {}): any =>
  EditorFolding.updateLayout(
    {
      charWidth: 10,
      cursorWidth: 0,
      deltaY: 0,
      height: 200,
      isMonospaceFont: true,
      itemHeight: 20,
      lines,
      minimumSliderSize: 20,
      numberOfVisibleLines: 10,
      rowHeight: 20,
      tabSize: 2,
      width: 114,
      wordWrap: true,
      ...overrides,
    },
    foldingRanges,
  )

const lines = ['first', 'hello big world abcdefghijklmn', '', 'last']

test('repeats wrapped rows in the layout', () => {
  const editor = createEditor(lines)
  expect(editor.wrapBreaks).toStrictEqual({ 1: [10, 16, 26] })
  expect(editor.viewLineIndices).toStrictEqual([0, 1, 1, 1, 1, 2, 3])
  expect(editor.visibleLineIndices).toStrictEqual([0, 1, 2, 3])
})

test('maps every document position to a visual row and back', () => {
  const editor = createEditor(['漢字漢字漢字漢字', '\t\thello world again', '', 'abcdefghijklmnopqrstuvwxyz'])
  for (const [rowIndex, line] of editor.lines.entries()) {
    for (let columnIndex = 0; columnIndex <= line.length; columnIndex++) {
      const part = VisualPosition.getRowPart(editor, rowIndex, columnIndex)
      expect(columnIndex).toBeGreaterThanOrEqual(part.start)
      expect(columnIndex).toBeLessThanOrEqual(part.end)
      expect(VisualPosition.getVisualRowAt(editor, rowIndex, columnIndex)).toBe(part.visualRow)
      expect(VisualPosition.getRowPartAtVisualRow(editor, part.visualRow)).toStrictEqual(part)
    }
  }
})

test('a wrap position belongs to the start of the next visual row', () => {
  const editor = createEditor(lines)
  expect(VisualPosition.getRowPart(editor, 1, 9)).toMatchObject({ end: 10, isLast: false, start: 0, visualRow: 1 })
  expect(VisualPosition.getRowPart(editor, 1, 10)).toMatchObject({ end: 16, start: 10, text: 'world ', visualRow: 2 })
  expect(VisualPosition.getVisualColumn(editor, 1, 12)).toBe(2)
  expect(VisualPosition.getVisualColumn(editor, 0, 3)).toBe(3)
})

test('composes with folded rows', () => {
  const editor = createEditor(['a {', 'hidden hidden hidden', '}', 'hello big world', 'end'], { foldingRanges: [{ end: 2, start: 0 }] })
  expect(editor.viewLineIndices).toStrictEqual([0, 3, 3, 4])
  expect(VisualPosition.getVisualRowAt(editor, 3, 12)).toBe(2)
  expect(VisualPosition.getRowPartAtVisualRow(editor, 3)).toMatchObject({ rowIndex: 4, visualRow: 3 })
})

test('maps folded rows when no row wraps', () => {
  const editor = createEditor(['a {', 'b', '}', 'c'], { foldingRanges: [{ end: 2, start: 0 }] })
  expect(VisualPosition.isWrapped(editor)).toBe(false)
  expect(VisualPosition.getVisualRow(editor, 3)).toBe(1)
  expect(VisualPosition.getRowPartAtVisualRow(editor, 1)).toMatchObject({ rowIndex: 3 })
})

test('clamps visual rows to the document', () => {
  const editor = createEditor(['a', 'hello big world'])
  expect(VisualPosition.getRowPartAtVisualRow(editor, 100)).toMatchObject({ rowIndex: 1, start: 10 })
})

test('returns visible parts when the first line is partially scrolled', () => {
  const editor = createEditor(['abcdefghij'.repeat(5), 'end'], { deltaY: 45, height: 40, numberOfVisibleLines: 2 })
  expect(editor.firstVisiblePartIndex).toBe(2)
  expect(VisualPosition.getVisibleRowParts(editor)).toMatchObject([
    { start: 20, visualRow: 2 },
    { start: 30, visualRow: 3 },
    { start: 40, visualRow: 4 },
  ])
})

test('splits ranges at wrap positions', () => {
  const editor = createEditor(lines)
  expect(VisualPosition.getRangeParts(editor, 1, 6, 18)).toMatchObject([
    { endColumn: 10, startColumn: 6, visualRow: 1 },
    { endColumn: 6, startColumn: 0, visualRow: 2 },
    { endColumn: 2, startColumn: 0, visualRow: 3 },
  ])
  expect(VisualPosition.getRangeParts(editor, 1, 12, 12)).toMatchObject([{ endColumn: 2, startColumn: 2, visualRow: 2 }])
})

test('omits range parts outside of the viewport', () => {
  const editor = createEditor(['abcdefghij'.repeat(100)], { height: 40, numberOfVisibleLines: 2 })
  expect(VisualPosition.getRangeParts(editor, 0, 0, 1000)).toHaveLength(2)
})

test('scrolls to the last visual row', () => {
  const editor = createEditor(['abcdefghij'.repeat(100)])
  expect(editor.finalDeltaY).toBe(100 * 20 - 200)
})
