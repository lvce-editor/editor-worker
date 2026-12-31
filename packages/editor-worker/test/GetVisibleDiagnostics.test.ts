import { expect, test } from '@jest/globals'
import { TextMeasurementWorker } from '@lvce-editor/rpc-registry'
import { getVisibleDiagnostics } from '../src/parts/GetVisibleDiagnostics/GetVisibleDiagnostics.ts'

test('renders a diagnostic on its reported row', async () => {
  const editor = {
    charWidth: 8,
    fontFamily: 'monospace',
    fontSize: 14,
    fontWeight: 400,
    isMonospaceFont: true,
    letterSpacing: 0,
    lines: ['first', 'second'],
    minLineY: 0,
    rowHeight: 20,
    tabSize: 2,
    width: 800,
  }
  const diagnostics = [
    {
      code: 1,
      columnIndex: 0,
      endColumnIndex: 1,
      endRowIndex: 1,
      message: 'error',
      rowIndex: 1,
      source: 'test',
      type: 'error',
      uri: '/test.xyz',
    },
  ]

  await expect(getVisibleDiagnostics(editor, diagnostics)).resolves.toStrictEqual([
    {
      height: 20,
      type: 'error',
      width: 8,
      x: 0,
      y: 20,
    },
  ])
})

test('renders a one-character highlight for an empty diagnostic range', async () => {
  const editor = {
    charWidth: 8,
    fontFamily: 'monospace',
    fontSize: 14,
    fontWeight: 400,
    isMonospaceFont: true,
    letterSpacing: 0,
    lines: ['first', 'second'],
    minLineY: 0,
    rowHeight: 20,
    tabSize: 2,
    width: 800,
  }
  const diagnostics = [
    {
      code: 1,
      columnIndex: 2,
      endColumnIndex: 2,
      endRowIndex: 1,
      message: 'error',
      rowIndex: 1,
      source: 'eslint',
      type: 'error',
      uri: '/test.yml',
    },
  ]

  await expect(getVisibleDiagnostics(editor, diagnostics)).resolves.toStrictEqual([
    {
      height: 20,
      type: 'error',
      width: 8,
      x: 16,
      y: 20,
    },
  ])
})

test('measures diagnostic width from the rendered text range', async () => {
  using _mockRpc = TextMeasurementWorker.registerMockRpc({
    'TextMeasurement.measureTextWidth'(text: string, _fontWeight: number, _fontSize: number, _fontFamily: string, letterSpacing: number) {
      const characterWidths: Record<string, number> = { a: 5, i: 4, W: 12 }
      const width = [...text].reduce((total, character) => total + (characterWidths[character] || 0), 0)
      return width + Math.max(0, text.length - 1) * letterSpacing
    },
  })
  const editor = {
    charWidth: 10,
    fontFamily: 'test font',
    fontSize: 14,
    fontWeight: 400,
    isMonospaceFont: false,
    letterSpacing: 1,
    lines: ['aWii'],
    minLineY: 0,
    rowHeight: 20,
    tabSize: 2,
    width: 800,
  }
  const diagnostics = [
    {
      code: 1,
      columnIndex: 1,
      endColumnIndex: 4,
      endRowIndex: 0,
      message: 'error',
      rowIndex: 0,
      source: 'test',
      type: 'error',
      uri: '/test.xyz',
    },
  ]

  await expect(getVisibleDiagnostics(editor, diagnostics)).resolves.toStrictEqual([
    {
      height: 20,
      type: 'error',
      width: 23,
      x: 5,
      y: 0,
    },
  ])
})

test('extends a multi-row diagnostic to the end of its start row', async () => {
  const editor = {
    charWidth: 8,
    fontFamily: 'monospace',
    fontSize: 14,
    fontWeight: 400,
    isMonospaceFont: true,
    letterSpacing: 0,
    lines: ['await foo(', '  bar,', '}))'],
    minLineY: 0,
    rowHeight: 20,
    tabSize: 2,
    width: 800,
  }
  const diagnostics = [
    {
      code: 80_007,
      columnIndex: 0,
      endColumnIndex: 3,
      endRowIndex: 2,
      message: "'await' has no effect on the type of this expression.",
      rowIndex: 0,
      source: 'ts',
      type: 'warning',
      uri: '/test.ts',
    },
  ]

  await expect(getVisibleDiagnostics(editor, diagnostics)).resolves.toStrictEqual([
    {
      height: 20,
      type: 'warning',
      width: 80,
      x: 0,
      y: 0,
    },
  ])
})

test('measures diagnostic width across tabs', async () => {
  const editor = {
    charWidth: 8,
    fontFamily: 'monospace',
    fontSize: 14,
    fontWeight: 400,
    isMonospaceFont: true,
    letterSpacing: 0,
    lines: ['a\tb'],
    minLineY: 0,
    rowHeight: 20,
    tabSize: 2,
    width: 800,
  }
  const diagnostics = [
    {
      code: 1,
      columnIndex: 0,
      endColumnIndex: 3,
      endRowIndex: 0,
      message: 'error',
      rowIndex: 0,
      source: 'test',
      type: 'error',
      uri: '/test.xyz',
    },
  ]

  await expect(getVisibleDiagnostics(editor, diagnostics)).resolves.toStrictEqual([
    {
      height: 20,
      type: 'error',
      width: 32,
      x: 0,
      y: 0,
    },
  ])
})

test('renders a diagnostic on trailing whitespace after the last visible character', async () => {
  const editor = {
    charWidth: 8,
    fontFamily: 'monospace',
    fontSize: 14,
    fontWeight: 400,
    isMonospaceFont: true,
    letterSpacing: 0,
    lines: ['Some text '],
    minLineY: 0,
    rowHeight: 20,
    tabSize: 2,
    width: 800,
  }
  const diagnostics = [
    {
      code: 'MD009',
      columnIndex: 9,
      endColumnIndex: 10,
      endRowIndex: 0,
      message: 'trailing space',
      rowIndex: 0,
      source: 'markdownlint',
      type: 'warning',
      uri: '/test.md',
    },
  ]

  await expect(getVisibleDiagnostics(editor, diagnostics)).resolves.toStrictEqual([
    {
      height: 20,
      type: 'warning',
      width: 8,
      x: 72,
      y: 0,
    },
  ])
})

test('renders a one-character diagnostic at the end of a line', async () => {
  const editor = {
    charWidth: 8,
    fontFamily: 'monospace',
    fontSize: 14,
    fontWeight: 400,
    isMonospaceFont: true,
    letterSpacing: 0,
    lines: ['first', 'port = '],
    minLineY: 0,
    rowHeight: 20,
    tabSize: 2,
    width: 800,
  }
  const diagnostics = [
    {
      code: 'toml',
      columnIndex: 7,
      endColumnIndex: 7,
      endRowIndex: 1,
      message: 'missing value',
      rowIndex: 1,
      source: 'toml',
      type: 'error',
      uri: '/test.toml',
    },
  ]

  await expect(getVisibleDiagnostics(editor, diagnostics)).resolves.toStrictEqual([
    {
      height: 20,
      type: 'error',
      width: 8,
      x: 56,
      y: 20,
    },
  ])
})
