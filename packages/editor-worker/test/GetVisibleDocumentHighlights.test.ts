import { expect, test } from '@jest/globals'
import {
  getRetainedDocumentHighlights,
  getVisibleDocumentHighlights,
} from '../src/parts/GetVisibleDocumentHighlights/GetVisibleDocumentHighlights.ts'

const createEditor = (lines: readonly string[], documentHighlights: readonly any[], selections = new Uint32Array([0, 0, 0, 0])) =>
  ({
    charWidth: 8,
    deltaY: 0,
    differences: lines.map(() => 0),
    documentHighlights,
    documentHighlightsEnabled: true,
    foldingRanges: [],
    fontFamily: 'monospace',
    fontSize: 14,
    fontWeight: 400,
    isMonospaceFont: true,
    itemHeight: 20,
    letterSpacing: 0,
    lines,
    maxLineY: lines.length,
    minLineY: 0,
    rowHeight: 20,
    selections,
    tabSize: 2,
    uri: '/test.html',
    visibleLineIndices: lines.map((_, index) => index),
    width: 200,
  }) as any

const openTag = { endColumnIndex: 4, endRowIndex: 0, kind: 'text', startColumnIndex: 1, startRowIndex: 0 }
const closeTag = { endColumnIndex: 5, endRowIndex: 2, kind: 'write', startColumnIndex: 2, startRowIndex: 2 }

test('getVisibleDocumentHighlights positions highlights', async () => {
  const editor = createEditor(['<div>', '  a', '</div>'], [openTag, closeTag])

  await expect(getVisibleDocumentHighlights(editor)).resolves.toStrictEqual([
    { height: 20, kind: 'text', width: 24, x: 8, y: 0 },
    { height: 20, kind: 'write', width: 24, x: 16, y: 40 },
  ])
})

test('getVisibleDocumentHighlights only renders visible rows', async () => {
  const editor = {
    ...createEditor(['<div>', '  a', '</div>'], [openTag, closeTag]),
    deltaY: 20,
    maxLineY: 3,
    minLineY: 1,
    visibleLineIndices: [1, 2],
  }

  await expect(getVisibleDocumentHighlights(editor)).resolves.toStrictEqual([{ height: 20, kind: 'write', width: 24, x: 16, y: 20 }])
})

test('getVisibleDocumentHighlights splits multiline highlights per row', async () => {
  const editor = createEditor(['ab', '', 'cd'], [{ endColumnIndex: 1, endRowIndex: 2, kind: 'text', startColumnIndex: 1, startRowIndex: 0 }])

  await expect(getVisibleDocumentHighlights(editor)).resolves.toStrictEqual([
    { height: 20, kind: 'text', width: 8, x: 8, y: 0 },
    { height: 20, kind: 'text', width: 8, x: 0, y: 40 },
  ])
})

test('getVisibleDocumentHighlights returns no infos without highlights', async () => {
  await expect(getVisibleDocumentHighlights(createEditor(['a'], []))).resolves.toStrictEqual([])
})

test('getRetainedDocumentHighlights keeps new provider results', () => {
  const oldState = createEditor(['<div>'], [])
  const highlights = [openTag]
  const newState = { ...oldState, documentHighlights: highlights }

  expect(getRetainedDocumentHighlights(oldState, newState)).toBe(highlights)
})

test('getRetainedDocumentHighlights clears highlights on edits', () => {
  const oldState = createEditor(['<div>'], [openTag])
  const newState = { ...oldState, lines: ['<divx>'] }

  expect(getRetainedDocumentHighlights(oldState, newState)).toStrictEqual([])
})

test('getRetainedDocumentHighlights keeps highlights while the cursor stays inside one', () => {
  const highlights = [openTag]
  const oldState = createEditor(['<div>'], highlights, new Uint32Array([0, 1, 0, 1]))
  const newState = { ...oldState, selections: new Uint32Array([0, 4, 0, 4]) }

  expect(getRetainedDocumentHighlights(oldState, newState)).toBe(highlights)
})

test('getRetainedDocumentHighlights clears highlights when the cursor leaves them or selects text', () => {
  const oldState = createEditor(['<div> text'], [openTag], new Uint32Array([0, 1, 0, 1]))

  expect(getRetainedDocumentHighlights(oldState, { ...oldState, selections: new Uint32Array([0, 8, 0, 8]) })).toStrictEqual([])
  expect(getRetainedDocumentHighlights(oldState, { ...oldState, selections: new Uint32Array([0, 1, 0, 3]) })).toStrictEqual([])
})

test('getRetainedDocumentHighlights clears highlights when disabled', () => {
  const oldState = createEditor(['<div>'], [openTag])

  expect(getRetainedDocumentHighlights(oldState, { ...oldState, documentHighlightsEnabled: false })).toStrictEqual([])
})
