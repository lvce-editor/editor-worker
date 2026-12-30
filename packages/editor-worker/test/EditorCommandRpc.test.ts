import { beforeEach, expect, test } from '@jest/globals'
import { MockRpc } from '@lvce-editor/rpc'
import { ExtensionHost, RendererWorker, SyntaxHighlightingWorker, TextMeasurementWorker } from '@lvce-editor/rpc-registry'

TextMeasurementWorker.set(
  MockRpc.create({ commandMap: {}, invoke: async (_method: string, ...params: readonly unknown[]) => (params[0] as string).length * 8 }),
)

const rpc = MockRpc.create({ commandMap: {}, invoke: async () => undefined })
ExtensionHost.set(rpc)
RendererWorker.set(rpc)
SyntaxHighlightingWorker.set(MockRpc.create({ commandMap: {}, invoke: async () => [{}] }))

import { commandMap } from '../src/parts/CommandMap/CommandMap.ts'
import * as EditorStates from '../src/parts/EditorStates/EditorStates.ts'
import { emptyEditor } from '../src/parts/EmptyEditor/EmptyEditor.ts'

beforeEach(() => {
  EditorStates.clear()
})

test('editor mutation RPC acknowledges completion without returning document history', async () => {
  const uid = 71
  const editor = {
    ...emptyEditor,
    initial: false,
    invalidStartIndex: 0,
    lines: ['first frame'],
    numberOfVisibleLines: 32,
    selections: new Uint32Array([0, 0, 0, 0]),
    uid,
    uri: 'untitled:bad-apple',
  }
  EditorStates.set(uid, editor, editor)
  try {
    const result = await commandMap['Editor.setText'](uid, 'second frame')
    expect(EditorStates.get(uid).newState.lines).toStrictEqual(['second frame'])
    expect(EditorStates.get(uid).newState.undoStack).toHaveLength(1)
    expect(result).toBeUndefined()
    expect(await commandMap['Editor.getText'](uid)).toBe('second frame')
    expect(await commandMap['Editor.redo'](uid)).toBeUndefined()
    expect(await commandMap['Editor.undo'](uid)).toBeUndefined()
    expect(await commandMap['Editor.getText'](uid)).toBe('first frame')
  } finally {
    EditorStates.dispose(uid)
  }
})

test('getCursorXAtColumn measures the x position of a column in the editor', async () => {
  const uid = 73
  const editor = {
    ...emptyEditor,
    charWidth: 8,
    columnWidth: 8,
    fontFamily: 'monospace',
    fontSize: 14,
    fontWeight: 400,
    gutterWidth: 29,
    isMonospaceFont: true,
    letterSpacing: 0,
    lines: ['hello'],
    rowHeight: 20,
    selections: new Uint32Array([0, 5, 0, 5]),
    tabSize: 4,
    uid,
    width: 180,
    x: 300,
    y: 50,
  }
  EditorStates.set(uid, editor, editor)
  try {
    expect(await commandMap['Editor.getCursorXAtColumn'](uid, 0, 0)).toBe(329)
    expect(await commandMap['Editor.getCursorXAtColumn'](uid, 0, 2)).toBe(345)
    expect(await commandMap['Editor.getCursorXAtColumn'](uid, 0, 5)).toBe(369)
  } finally {
    EditorStates.dispose(uid)
  }
})

test('getCursorXAtColumn matches the cursor position in a monospace editor when the line is wider than the editor', async () => {
  const uid = 74
  const editor = {
    ...emptyEditor,
    charWidth: 8,
    columnWidth: 8,
    fontFamily: 'monospace',
    fontSize: 14,
    fontWeight: 400,
    gutterWidth: 29,
    isMonospaceFont: true,
    letterSpacing: 0,
    lines: [' '.repeat(100)],
    rowHeight: 20,
    selections: new Uint32Array([0, 90, 0, 90]),
    tabSize: 4,
    uid,
    width: 180,
    x: 300,
    y: 50,
  }
  EditorStates.set(uid, editor, editor)
  try {
    // The measured width of 90 columns exceeds the editor width, so it must not be capped at the editor edge.
    expect(await commandMap['Editor.getCursorXAtColumn'](uid, 0, 90)).toBe(300 + 29 + 90 * 8)
    expect(await commandMap['Editor.getPositionAtCursor'](uid)).toMatchObject({ x: 300 + 29 + 90 * 8 })
  } finally {
    EditorStates.dispose(uid)
  }
})

test('getCompletionContext returns the cursor, current word, and optional line in one RPC', async () => {
  const uid = 72
  const editor = {
    ...emptyEditor,
    columnWidth: 8,
    gutterWidth: 29,
    lines: ['hello'],
    rowHeight: 20,
    selections: new Uint32Array([0, 5, 0, 5]),
    uid,
    width: 180,
    x: 300,
    y: 50,
  }
  EditorStates.set(uid, editor, editor)
  try {
    expect(commandMap['Editor.getCompletionContext'](uid, true)).toStrictEqual({
      columnIndex: 5,
      editorWidth: 180,
      editorX: 300,
      line: 'hello',
      rowIndex: 0,
      x: 369,
      y: 70,
    })
    const context = commandMap['Editor.getCompletionContext'](uid)
    expect(context).toMatchObject({ wordBefore: 'hello' })
    expect(context).not.toHaveProperty('line')
  } finally {
    EditorStates.dispose(uid)
  }
})
