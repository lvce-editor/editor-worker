import { expect, test } from '@jest/globals'
import { getScrollBarDiagnostics } from '../src/parts/GetScrollBarDiagnostics/GetScrollBarDiagnostics.ts'

test('returns one severity-preserving marker per diagnostic', () => {
  const editor = {
    height: 100,
    lines: ['one', 'two', 'three', 'four'],
  }
  const diagnostics = [
    { rowIndex: 1, type: 'warning' },
    { rowIndex: 3, type: 'error' },
  ]

  expect(getScrollBarDiagnostics(editor, diagnostics as any)).toStrictEqual([
    { height: 3, top: 25, type: 'warning' },
    { height: 3, top: 75, type: 'error' },
  ])
})

test('returns no markers when there are no diagnostics', () => {
  expect(getScrollBarDiagnostics({ height: 100, lines: ['one'] }, [])).toStrictEqual([])
})

test('positions markers at their row when the editor content does not need a scrollbar', () => {
  const editor = {
    height: 400,
    lines: ['one', 'two', 'three'],
    rowHeight: 20,
  }

  expect(getScrollBarDiagnostics(editor, [{ rowIndex: 1, type: 'error' }] as any)).toStrictEqual([{ height: 3, top: 20, type: 'error' }])
})

test('positions markers of a short document by row height', () => {
  const editor = {
    height: 400,
    lines: ['one', 'two', 'three'],
    rowHeight: 20,
  }

  expect(
    getScrollBarDiagnostics(editor, [
      { rowIndex: 0, type: 'warning' },
      { rowIndex: 2, type: 'error' },
    ] as any),
  ).toStrictEqual([
    { height: 3, top: 0, type: 'warning' },
    { height: 3, top: 40, type: 'error' },
  ])
})

test('keeps proportional markers when the content exactly fills the editor', () => {
  const lines = Array.from({ length: 20 }, (_, index) => `line ${index}`)
  const editor = {
    height: 400,
    lines,
    rowHeight: 20,
  }

  expect(getScrollBarDiagnostics(editor, [{ rowIndex: 10, type: 'error' }] as any)).toStrictEqual([{ height: 3, top: 200, type: 'error' }])
})

test('keeps proportional markers when the content is taller than the editor', () => {
  const lines = Array.from({ length: 100 }, (_, index) => `line ${index}`)
  const editor = {
    height: 400,
    lines,
    rowHeight: 20,
  }

  expect(getScrollBarDiagnostics(editor, [{ rowIndex: 50, type: 'error' }] as any)).toStrictEqual([{ height: 3, top: 200, type: 'error' }])
})

test('positions markers of a short document by its visual row when lines wrap', () => {
  const editor = {
    height: 400,
    lines: ['one', 'two-long', 'three'],
    rowHeight: 20,
    viewLineIndices: [0, 1, 1, 2],
  }

  expect(getScrollBarDiagnostics(editor, [{ columnIndex: 0, rowIndex: 2, type: 'error' }] as any)).toStrictEqual([
    { height: 3, top: 60, type: 'error' },
  ])
})

test('falls back to the editor height when the row height is unknown', () => {
  const editor = {
    height: 400,
    lines: ['one', 'two', 'three'],
    rowHeight: 0,
  }

  expect(getScrollBarDiagnostics(editor, [{ rowIndex: 1, type: 'error' }] as any)).toStrictEqual([{ height: 3, top: 133, type: 'error' }])
})

test('keeps an out-of-range marker inside the diagnostic track', () => {
  const editor = {
    height: 100,
    lines: ['one', 'two'],
  }

  expect(getScrollBarDiagnostics(editor, [{ rowIndex: 2, type: 'error' }] as any)).toStrictEqual([{ height: 3, top: 97, type: 'error' }])
})

test('supports diagnostics while an empty document is loading', () => {
  const editor = {
    height: 100,
    lines: [],
  }

  expect(getScrollBarDiagnostics(editor, [{ rowIndex: 0, type: 'warning' }] as any)).toStrictEqual([{ height: 3, top: 0, type: 'warning' }])
})
