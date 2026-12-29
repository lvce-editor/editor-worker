import { expect, test } from '@jest/globals'
import { MockRpc } from '@lvce-editor/rpc'
import { ExtensionHost, RendererWorker, SyntaxHighlightingWorker, TextMeasurementWorker } from '@lvce-editor/rpc-registry'

TextMeasurementWorker.set(
  MockRpc.create({ commandMap: {}, invoke: async (_method: string, ...params: readonly unknown[]) => (params[0] as string).length * 8 }),
)

const mockRpc = MockRpc.create({
  commandMap: {},
  invoke: async (method: string) => {
    return undefined
  },
})
ExtensionHost.set(mockRpc)
RendererWorker.set(mockRpc)
SyntaxHighlightingWorker.set(
  MockRpc.create({
    commandMap: {},
    invoke: async () => [{}],
  }),
)

import { commandMap } from '../src/parts/CommandMap/CommandMap.ts'
import * as Editor from '../src/parts/Editor/Editor.ts'
import * as EditorCommandUndo from '../src/parts/EditorCommand/EditorCommandUndo.ts'
import * as EditOrigin from '../src/parts/EditOrigin/EditOrigin.ts'
import * as EditorStates from '../src/parts/EditorStates/EditorStates.ts'
import { emptyEditor } from '../src/parts/EmptyEditor/EmptyEditor.ts'
import * as GetDocumentEdits from '../src/parts/GetDocumentEdits/GetDocumentEdits.ts'

const createChange = (text: string, columnIndex: number) => ({
  deleted: [''],
  end: { columnIndex, rowIndex: 0 },
  inserted: [text],
  origin: EditOrigin.EditorType,
  start: { columnIndex, rowIndex: 0 },
})

test('undo - inserted character', async () => {
  const editor = {
    ...emptyEditor,
    decorations: [],
    invalidStartIndex: 0,
    lineCache: [],
    lines: ['a'],
    minLineY: 0,
    numberOfVisibleLines: 32,
    selections: new Uint32Array([0, 0, 1, 1]),
    undoStack: [
      [
        {
          deleted: [''],
          end: {
            columnIndex: 0,
            rowIndex: 0,
          },
          inserted: ['a'],
          origin: EditOrigin.EditorType,
          start: {
            columnIndex: 0,
            rowIndex: 0,
          },
        },
      ],
    ],
  }
  const newEditor = await EditorCommandUndo.undo(editor)
  expect(newEditor.lines).toStrictEqual([''])
})

test('undo - contiguous typing group', async () => {
  const editor = {
    ...emptyEditor,
    decorations: [],
    invalidStartIndex: 0,
    lineCache: [],
    lines: ['abc'],
    minLineY: 0,
    numberOfVisibleLines: 32,
    selections: new Uint32Array([0, 3, 0, 3]),
    undoStack: [
      [
        {
          deleted: [''],
          end: {
            columnIndex: 0,
            rowIndex: 0,
          },
          inserted: ['abc'],
          origin: EditOrigin.EditorType,
          start: {
            columnIndex: 0,
            rowIndex: 0,
          },
        },
      ],
    ],
  }

  const newEditor = await EditorCommandUndo.undo(editor)

  expect(newEditor.lines).toStrictEqual([''])
})

test('undo - replace all with shorter text', async () => {
  const original = 'replace me; replace me; Replace Me'
  const documentEdits = GetDocumentEdits.getDocumentEdits({ lines: [original] }, [
    { endOffset: 10, inserted: 'updated', startOffset: 0 },
    { endOffset: 22, inserted: 'updated', startOffset: 12 },
    { endOffset: 34, inserted: 'Updated', startOffset: 24 },
  ])
  const editor = {
    ...emptyEditor,
    decorations: [],
    invalidStartIndex: 0,
    lineCache: [],
    lines: ['updated; updated; Updated'],
    minLineY: 0,
    numberOfVisibleLines: 32,
    selections: new Uint32Array([0, 0, 0, 0]),
    undoStack: [documentEdits],
  }

  const newEditor = await EditorCommandUndo.undo(editor)

  expect(newEditor.lines).toStrictEqual([original])
})

test('schedule document edits - coalesces contiguous typing', async () => {
  let editor = {
    ...emptyEditor,
    invalidStartIndex: 0,
    lines: [''],
    modified: false,
    selections: new Uint32Array([0, 0, 0, 0]),
    uid: 1,
    uri: 'file:///test.txt',
  }

  editor = await Editor.scheduleDocumentAndCursorsSelections(editor, [createChange('a', 0)])
  editor = await Editor.scheduleDocumentAndCursorsSelections(editor, [createChange('b', 1)])

  expect(editor.undoStack).toStrictEqual([[{ ...createChange('a', 0), inserted: ['ab'] }]])
})

test('schedule post-save formatting edits without notifying the tab while keeping the editor modified', async () => {
  using rendererWorkerRpc = RendererWorker.registerMockRpc({ 'Main.handleModifiedStatusChange': () => {} })
  const editor = {
    ...emptyEditor,
    invalidStartIndex: 0,
    lines: [''],
    modified: false,
    selections: new Uint32Array([0, 0, 0, 0]),
    uid: 1,
    uri: 'file:///test.txt',
  }

  const formattedEditor = await Editor.scheduleDocumentAndCursorsSelections(editor, [createChange('formatted', 0)], {
    options: {
      notifyModifiedStatusChange: false,
    },
  })

  expect(formattedEditor.lines).toStrictEqual(['formatted'])
  expect(formattedEditor.modified).toBe(true)
  expect(rendererWorkerRpc.invocations).not.toContainEqual(['Main.handleModifiedStatusChange', 'file:///test.txt', true])
})

test('schedule ordinary document edits and notify the tab about modified status', async () => {
  using rendererWorkerRpc = RendererWorker.registerMockRpc({ 'Main.handleModifiedStatusChange': () => {} })
  const editor = {
    ...emptyEditor,
    invalidStartIndex: 0,
    lines: [''],
    modified: false,
    selections: new Uint32Array([0, 0, 0, 0]),
    uid: 1,
    uri: 'file:///test.txt',
  }

  await Editor.scheduleDocumentAndCursorsSelections(editor, [createChange('typed', 0)])

  expect(rendererWorkerRpc.invocations).toContainEqual(['Main.handleModifiedStatusChange', 'file:///test.txt', true])
})

test('beforeinput coalesces contiguous typing into one undo', async () => {
  const uid = 1
  const editor = {
    ...emptyEditor,
    initial: false,
    invalidStartIndex: 0,
    lines: [''],
    modified: false,
    numberOfVisibleLines: 32,
    selections: new Uint32Array([0, 0, 0, 0]),
    uid,
    uri: 'file:///test.txt',
  }
  EditorStates.set(uid, editor, editor)

  await commandMap['Editor.handleBeforeInput'](uid, 'insertText', 'a')
  await commandMap['Editor.handleKeyUp'](uid, 'a')
  await commandMap['Editor.handleBeforeInput'](uid, 'insertText', 'b')
  await commandMap['Editor.handleKeyUp'](uid, 'b')
  await commandMap['Editor.handleBeforeInput'](uid, 'insertText', 'c')
  await commandMap['Editor.handleKeyUp'](uid, 'c')
  await commandMap['Editor.undo'](uid)

  expect(EditorStates.get(uid).newState.lines).toStrictEqual([''])
  EditorStates.dispose(uid)
})

test('undo - deleted character', async () => {
  const editor = {
    ...emptyEditor,
    decorations: [],
    invalidStartIndex: 0,
    lineCache: [],
    lines: [''],
    minLineY: 0,
    numberOfVisibleLines: 32,
    selections: new Uint32Array([0, 0, 1, 1]),
    undoStack: [
      [
        {
          deleted: ['a'],
          end: {
            columnIndex: 0,
            rowIndex: 0,
          },
          inserted: [''],
          origin: EditOrigin.EditorType,
          start: {
            columnIndex: 0,
            rowIndex: 0,
          },
        },
      ],
    ],
  }
  const newEditor = await EditorCommandUndo.undo(editor)
  expect(newEditor.lines).toStrictEqual(['a'])
})

test('undo - empty undoStack', async () => {
  const editor = {
    ...emptyEditor,
    decorations: [],
    invalidStartIndex: 0,
    lineCache: [],
    lines: [''],
    minLineY: 0,
    numberOfVisibleLines: 32,
    selections: new Uint32Array([0, 0, 1, 1]),
    undoStack: [],
  }
  const newEditor = await EditorCommandUndo.undo(editor)
  expect(newEditor).toBe(editor)
})
