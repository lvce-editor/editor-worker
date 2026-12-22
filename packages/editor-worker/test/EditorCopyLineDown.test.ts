import { expect, test } from '@jest/globals'
import { MockRpc } from '@lvce-editor/rpc'
import { ExtensionHost, RendererWorker } from '@lvce-editor/rpc-registry'

const mockRpc = MockRpc.create({
  commandMap: {},
  invoke: async (method: string) => {
    return undefined
  },
})
ExtensionHost.set(mockRpc)
RendererWorker.set(mockRpc)

import * as EditorCopyLineDown from '../src/parts/EditorCommand/EditorCommandCopyLineDown.ts'
import * as EditorCommandRedo from '../src/parts/EditorCommand/EditorCommandRedo.ts'
import * as EditorCommandUndo from '../src/parts/EditorCommand/EditorCommandUndo.ts'
import * as EditorSelection from '../src/parts/EditorSelection/EditorSelection.ts'
import * as TokenizePlainText from '../src/parts/TokenizePlainText/TokenizePlainText.ts'

test('editorCopyLineDown - cursor at start of line', async () => {
  const editor = {
    decorations: [],
    invalidStartIndex: 0,
    lineCache: [],
    lines: ['line 1', 'line 2', 'line 3'],
    minLineY: 0,
    numberOfVisibleLines: 32,
    primarySelectionIndex: 0,
    selections: EditorSelection.fromRange(0, 0, 0, 0),
    tokenizer: TokenizePlainText,
    undoStack: [],
  }
  expect(await EditorCopyLineDown.copyLineDown(editor)).toMatchObject({
    lines: ['line 1', 'line 1', 'line 2', 'line 3'],
    selections: EditorSelection.fromRange(1, 0, 1, 0),
  })
})

test('editorCopyLineDown - cursor in middle of line', async () => {
  const editor = {
    decorations: [],
    invalidStartIndex: 0,
    lineCache: [],
    lines: ['line 1', 'line 2', 'line 3'],
    minLineY: 0,
    numberOfVisibleLines: 32,
    primarySelectionIndex: 0,
    selections: EditorSelection.fromRange(0, 3, 0, 3),
    tokenizer: TokenizePlainText,
    undoStack: [],
  }
  expect(await EditorCopyLineDown.copyLineDown(editor)).toMatchObject({
    lines: ['line 1', 'line 1', 'line 2', 'line 3'],
    selections: EditorSelection.fromRange(1, 3, 1, 3),
  })
})

test('editorCopyLineDown - multiple cursors', async () => {
  const editor = {
    decorations: [],
    invalidStartIndex: 0,
    lineCache: [],
    lines: ['line 1', 'line 2', 'line 3'],
    minLineY: 0,
    numberOfVisibleLines: 32,
    primarySelectionIndex: 0,
    selections: new Uint32Array([0, 6, 0, 6, 1, 6, 1, 6]),
    tokenizer: TokenizePlainText,
    undoStack: [],
  }
  expect(await EditorCopyLineDown.copyLineDown(editor)).toMatchObject({
    lines: ['line 1', 'line 1', 'line 2', 'line 2', 'line 3'],
    selections: new Uint32Array([1, 6, 1, 6, 3, 6, 3, 6]),
  })
})

test('editorCopyLineDown - reveals the primary cursor after copying at the bottom of the viewport', async () => {
  const editor = {
    decorations: [],
    deltaY: 0,
    foldingRanges: [],
    height: 40,
    invalidStartIndex: 0,
    itemHeight: 20,
    lineCache: [],
    lines: ['one', 'two', 'three', 'four'],
    minimumSliderSize: 10,
    numberOfVisibleLines: 2,
    primarySelectionIndex: 4,
    rowHeight: 20,
    selections: EditorSelection.fromRanges([0, 0, 0, 0], [1, 0, 1, 0]),
    tokenizer: TokenizePlainText,
    undoStack: [],
  }

  const newEditor = await EditorCopyLineDown.copyLineDown(editor)

  expect(newEditor).toMatchObject({
    deltaY: 40,
    lines: ['one', 'one', 'two', 'two', 'three', 'four'],
    selections: EditorSelection.fromRanges([1, 0, 1, 0], [3, 0, 3, 0]),
  })
})

test('editorCopyLineDown - keeps the viewport when the primary cursor remains visible', async () => {
  const editor = {
    decorations: [],
    deltaY: 0,
    foldingRanges: [],
    height: 40,
    invalidStartIndex: 0,
    itemHeight: 20,
    lineCache: [],
    lines: ['one', 'two', 'three', 'four'],
    minimumSliderSize: 10,
    numberOfVisibleLines: 2,
    primarySelectionIndex: 0,
    rowHeight: 20,
    selections: EditorSelection.fromRange(0, 0, 0, 0),
    tokenizer: TokenizePlainText,
    undoStack: [],
  }

  const newEditor = await EditorCopyLineDown.copyLineDown(editor)

  expect(newEditor.deltaY).toBe(0)
})

test.each([0, 2])('editorCopyLineDown - cursor at end of row %i', async (row) => {
  const editor = {
    decorations: [],
    invalidStartIndex: 0,
    lineCache: [],
    lines: ['line 1', 'line 2', 'line 3'],
    minLineY: 0,
    numberOfVisibleLines: 32,
    primarySelectionIndex: 0,
    selections: EditorSelection.fromRange(row, 6, row, 6),
    tokenizer: TokenizePlainText,
    undoStack: [],
  }
  const lines = [...editor.lines]
  lines.splice(row, 0, lines[row])
  expect(await EditorCopyLineDown.copyLineDown(editor)).toMatchObject({
    lines,
    selections: EditorSelection.fromRange(row + 1, 6, row + 1, 6),
  })
})
test('editorCopyLineDown - multiple cursors on the same line', async () => {
  const editor = {
    decorations: [],
    invalidStartIndex: 0,
    lineCache: [],
    lines: ['line 1', 'line 2', 'line 3'],
    minLineY: 0,
    numberOfVisibleLines: 32,
    primarySelectionIndex: 0,
    selections: new Uint32Array([0, 2, 0, 2, 0, 6, 0, 6]),
    tokenizer: TokenizePlainText,
    undoStack: [],
  }
  expect(await EditorCopyLineDown.copyLineDown(editor)).toMatchObject({
    lines: ['line 1', 'line 1', 'line 2', 'line 3'],
    selections: new Uint32Array([1, 2, 1, 2, 1, 6, 1, 6]),
  })
})

test('editorCopyLineDown - multiline selection', async () => {
  const editor = {
    decorations: [],
    invalidStartIndex: 0,
    lineCache: [],
    lines: ['one', 'two', 'three', 'four'],
    minLineY: 0,
    numberOfVisibleLines: 32,
    primarySelectionIndex: 0,
    selections: EditorSelection.fromRange(1, 1, 2, 1),
    tokenizer: TokenizePlainText,
    undoStack: [],
  }

  expect(await EditorCopyLineDown.copyLineDown(editor)).toMatchObject({
    lines: ['one', 'two', 'three', 'two', 'three', 'four'],
    selections: EditorSelection.fromRange(3, 1, 4, 1),
  })
})

test('editorCopyLineDown - reversed multiline selection', async () => {
  const editor = {
    decorations: [],
    invalidStartIndex: 0,
    lineCache: [],
    lines: ['one', 'two', 'three', 'four'],
    minLineY: 0,
    numberOfVisibleLines: 32,
    primarySelectionIndex: 0,
    selections: EditorSelection.fromRange(2, 1, 1, 1),
    tokenizer: TokenizePlainText,
    undoStack: [],
  }

  expect(await EditorCopyLineDown.copyLineDown(editor)).toMatchObject({
    lines: ['one', 'two', 'three', 'two', 'three', 'four'],
    selections: EditorSelection.fromRange(4, 1, 3, 1),
  })
})

test('editorCopyLineDown - multiline selection ending at column zero', async () => {
  const editor = {
    decorations: [],
    invalidStartIndex: 0,
    lineCache: [],
    lines: ['one', 'two', 'three'],
    minLineY: 0,
    numberOfVisibleLines: 32,
    primarySelectionIndex: 0,
    selections: EditorSelection.fromRange(0, 1, 2, 0),
    tokenizer: TokenizePlainText,
    undoStack: [],
  }

  expect(await EditorCopyLineDown.copyLineDown(editor)).toMatchObject({
    lines: ['one', 'two', 'one', 'two', 'three'],
    selections: EditorSelection.fromRange(2, 1, 4, 0),
  })
})

test('editorCopyLineDown - undo restores a copied line', async () => {
  const editor = {
    decorations: [],
    invalidStartIndex: 0,
    lineCache: [],
    lines: ['one', 'two'],
    minLineY: 0,
    numberOfVisibleLines: 32,
    primarySelectionIndex: 0,
    selections: EditorSelection.fromRange(0, 1, 0, 1),
    tokenizer: TokenizePlainText,
    undoStack: [],
  }

  const copiedEditor = await EditorCopyLineDown.copyLineDown(editor)
  const undoneEditor = await EditorCommandUndo.undo(copiedEditor)

  expect(undoneEditor.lines).toStrictEqual(['one', 'two'])
  expect(undoneEditor.selections).toStrictEqual(EditorSelection.fromRange(0, 1, 0, 1))

  const redoneEditor = await EditorCommandRedo.redo(undoneEditor)
  expect(redoneEditor.lines).toStrictEqual(['one', 'one', 'two'])
  expect(redoneEditor.selections).toStrictEqual(EditorSelection.fromRange(1, 1, 1, 1))
})
