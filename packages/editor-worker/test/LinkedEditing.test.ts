import { expect, test } from '@jest/globals'
import { MockRpc } from '@lvce-editor/rpc'
import { ExtensionHost, RendererWorker, SyntaxHighlightingWorker, TextMeasurementWorker } from '@lvce-editor/rpc-registry'

TextMeasurementWorker.set(
  MockRpc.create({ commandMap: {}, invoke: async (_method: string, ...params: readonly unknown[]) => (params[0] as string).length * 8 }),
)

const mockRpc = MockRpc.create({
  commandMap: {},
  invoke: async () => undefined,
})
ExtensionHost.set(mockRpc)
RendererWorker.set(mockRpc)
SyntaxHighlightingWorker.set(MockRpc.create({ commandMap: {}, invoke: async () => [{}] }))

import type { LinkedEditingRange } from '../src/parts/LinkedEditing/LinkedEditing.ts'
import * as DeleteCharacterLeft from '../src/parts/EditorCommand/EditorCommandDeleteCharacterLeft.ts'
import * as DeleteCharacterRight from '../src/parts/EditorCommand/EditorCommandDeleteCharacterRight.ts'
import * as EditorCommandPasteText from '../src/parts/EditorCommand/EditorCommandPasteText.ts'
import * as EditorCommandType from '../src/parts/EditorCommand/EditorCommandType.ts'
import * as EditorCommandUndo from '../src/parts/EditorCommand/EditorCommandUndo.ts'
import { emptyEditor } from '../src/parts/EmptyEditor/EmptyEditor.ts'
import * as LinkedEditing from '../src/parts/LinkedEditing/LinkedEditing.ts'

const createEditor = (lines: readonly string[], selections: readonly number[], ranges: readonly LinkedEditingRange[], wordPattern?: string): any => ({
  ...emptyEditor,
  decorations: [],
  invalidStartIndex: 0,
  lines,
  linkedEditing: { lines, ranges, wordPattern: LinkedEditing.parseWordPattern(wordPattern) },
  linkedEditingEnabled: true,
  minLineY: 0,
  modified: false,
  numberOfVisibleLines: 32,
  selections: new Uint32Array(selections),
  uid: 1,
  undoStack: [],
  uri: 'file:///test.html',
})

const divRanges: readonly LinkedEditingRange[] = [
  { endColumnIndex: 4, rowIndex: 0, startColumnIndex: 1 },
  { endColumnIndex: 10, rowIndex: 0, startColumnIndex: 7 },
]

const getRanges = (editor: any): readonly LinkedEditingRange[] | undefined => LinkedEditing.getActiveRanges(editor)

test('typing inside the opening tag also edits the closing tag', async () => {
  const editor = createEditor(['<div></div>'], [0, 4, 0, 4], divRanges)
  const newEditor = await EditorCommandType.type(editor, 'x')
  expect(newEditor.lines).toStrictEqual(['<divx></divx>'])
  expect(newEditor.selections).toStrictEqual(new Uint32Array([0, 5, 0, 5]))
  expect(getRanges(newEditor)).toStrictEqual([
    { endColumnIndex: 5, rowIndex: 0, startColumnIndex: 1 },
    { endColumnIndex: 12, rowIndex: 0, startColumnIndex: 8 },
  ])
  expect(newEditor.undoStack).toHaveLength(1)
  expect(newEditor.undoStack[0]).toHaveLength(2)
})

test('typing inside the closing tag also edits the opening tag and keeps the cursor in the closing tag', async () => {
  const editor = createEditor(['<div></div>'], [0, 7, 0, 7], divRanges)
  const newEditor = await EditorCommandType.type(editor, 'a')
  expect(newEditor.lines).toStrictEqual(['<adiv></adiv>'])
  expect(newEditor.selections).toStrictEqual(new Uint32Array([0, 9, 0, 9]))
})

test('replacing a selected tag name edits all linked ranges', async () => {
  const editor = createEditor(['<div></div>'], [0, 1, 0, 4], divRanges)
  const newEditor = await EditorCommandType.type(editor, 'span')
  expect(newEditor.lines).toStrictEqual(['<span></span>'])
  expect(newEditor.selections).toStrictEqual(new Uint32Array([0, 5, 0, 5]))
})

test('ranges on different lines', async () => {
  const lines = ['<div>', '  text', '</div>']
  const ranges = [
    { endColumnIndex: 4, rowIndex: 0, startColumnIndex: 1 },
    { endColumnIndex: 5, rowIndex: 2, startColumnIndex: 2 },
  ]
  const editor = createEditor(lines, [2, 5, 2, 5], ranges)
  const newEditor = await DeleteCharacterLeft.deleteCharacterLeft(editor)
  expect(newEditor.lines).toStrictEqual(['<di>', '  text', '</di>'])
  expect(newEditor.selections).toStrictEqual(new Uint32Array([2, 4, 2, 4]))
})

test('delete left and delete right are mirrored', async () => {
  const editor = createEditor(['<div></div>'], [0, 2, 0, 2], divRanges)
  const afterDeleteLeft = await DeleteCharacterLeft.deleteCharacterLeft(editor)
  expect(afterDeleteLeft.lines).toStrictEqual(['<iv></iv>'])
  const afterDeleteRight = await DeleteCharacterRight.deleteCharacterRight(afterDeleteLeft)
  expect(afterDeleteRight.lines).toStrictEqual(['<v></v>'])
})

test('paste is mirrored', async () => {
  const editor = createEditor(['<div></div>'], [0, 1, 0, 4], divRanges)
  const newEditor = await EditorCommandPasteText.pasteText(editor, 'section')
  expect(newEditor.lines).toStrictEqual(['<section></section>'])
})

test('undo reverts all linked edits in one step', async () => {
  const editor = createEditor(['<div></div>'], [0, 1, 0, 4], divRanges)
  const newEditor = await EditorCommandType.type(editor, 'span')
  const undone = await EditorCommandUndo.undo(newEditor)
  expect(undone.lines).toStrictEqual(['<div></div>'])
  expect(undone.selections).toStrictEqual(new Uint32Array([0, 1, 0, 4]))
})

test('consecutive typing is merged into one undo step', async () => {
  let editor = createEditor(['<div></div>'], [0, 4, 0, 4], divRanges)
  for (const character of 'abc') {
    editor = await EditorCommandType.type(editor, character)
  }
  expect(editor.lines).toStrictEqual(['<divabc></divabc>'])
  expect(editor.undoStack).toHaveLength(1)
  const undone = await EditorCommandUndo.undo(editor)
  expect(undone.lines).toStrictEqual(['<div></div>'])
  expect(undone.selections).toStrictEqual(new Uint32Array([0, 4, 0, 4]))
})

test('edit outside the ranges ends linked editing', async () => {
  const editor = createEditor(
    ['<div> </div>'],
    [0, 5, 0, 5],
    [
      { endColumnIndex: 4, rowIndex: 0, startColumnIndex: 1 },
      { endColumnIndex: 11, rowIndex: 0, startColumnIndex: 8 },
    ],
  )
  const newEditor = await EditorCommandType.type(editor, 'x')
  expect(newEditor.lines).toStrictEqual(['<div>x </div>'])
  expect(newEditor.linkedEditing).toBeUndefined()
})

test('content not matching the word pattern ends linked editing', async () => {
  const editor = createEditor(['<div></div>'], [0, 4, 0, 4], divRanges, '[a-z]+')
  const newEditor = await EditorCommandType.type(editor, ' ')
  expect(newEditor.lines).toStrictEqual(['<div ></div>'])
  expect(newEditor.linkedEditing).toBeUndefined()
  const next = await EditorCommandType.type(newEditor, 'x')
  expect(next.lines).toStrictEqual(['<div x></div>'])
})

test('default word pattern rejects whitespace', async () => {
  const editor = createEditor(['<div></div>'], [0, 4, 0, 4], divRanges)
  const newEditor = await EditorCommandType.type(editor, ' ')
  expect(newEditor.lines).toStrictEqual(['<div ></div>'])
})

test('multiple cursors are not linked', async () => {
  const editor = createEditor(['<div></div>'], [0, 4, 0, 4, 0, 10, 0, 10], divRanges)
  const newEditor = await EditorCommandType.type(editor, 'x')
  expect(newEditor.lines).toStrictEqual(['<divx></divx>'])
  expect(newEditor.linkedEditing).toBeUndefined()
})

test('stale ranges are ignored', async () => {
  const editor = { ...createEditor(['<div></div>'], [0, 4, 0, 4], divRanges), lines: ['<div></div>'] }
  const newEditor = await EditorCommandType.type(editor, 'x')
  expect(newEditor.lines).toStrictEqual(['<divx></div>'])
})

test('disabled setting is respected', async () => {
  const editor = { ...createEditor(['<div></div>'], [0, 4, 0, 4], divRanges), linkedEditingEnabled: false }
  const newEditor = await EditorCommandType.type(editor, 'x')
  expect(newEditor.lines).toStrictEqual(['<divx></div>'])
})

test('toLinkedEditingRanges converts offsets', () => {
  const lines = ['<div>', '</div>']
  expect(
    LinkedEditing.toLinkedEditingRanges(
      lines,
      [
        { endOffset: 11, startOffset: 8 },
        { endOffset: 4, startOffset: 1 },
      ],
      2,
    ),
  ).toStrictEqual([
    { endColumnIndex: 4, rowIndex: 0, startColumnIndex: 1 },
    { endColumnIndex: 5, rowIndex: 1, startColumnIndex: 2 },
  ])
})

test('toLinkedEditingRanges rejects invalid ranges', () => {
  const lines = ['<div></div>']
  expect(LinkedEditing.toLinkedEditingRanges(lines, undefined, 2)).toBeUndefined()
  expect(LinkedEditing.toLinkedEditingRanges(lines, [{ endOffset: 1, startOffset: 4 }], 2)).toBeUndefined()
  expect(LinkedEditing.toLinkedEditingRanges(lines, [{ endOffset: 4, startOffset: 1 }], 8)).toBeUndefined()
  expect(
    LinkedEditing.toLinkedEditingRanges(
      lines,
      [
        { endOffset: 4, startOffset: 1 },
        { endOffset: 5, startOffset: 3 },
      ],
      2,
    ),
  ).toBeUndefined()
})
