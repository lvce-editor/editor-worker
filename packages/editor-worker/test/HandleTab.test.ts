import { beforeEach, expect, jest, test } from '@jest/globals'
import { ErrorWorker, ExtensionManagementWorker } from '@lvce-editor/rpc-registry'

const mockEditorType = {
  type: jest.fn(async (editor: any, text: string) => ({
    ...editor,
    insertedText: text,
  })),
}

jest.unstable_mockModule('../src/parts/EditorCommand/EditorCommandType.ts', () => mockEditorType)

const HandleTab = await import('../src/parts/HandleTab/HandleTab.ts')
const TabCompletion = await import('../src/parts/TabCompletion/TabCompletion.ts')

beforeEach(() => {
  mockEditorType.type.mockClear()
})

test('handleTab - indent selection', async () => {
  const editor = {
    decorations: [],
    invalidStartIndex: 0,
    lineCache: [],
    lines: ['one', 'two', 'three'],
    minLineY: 0,
    modified: true,
    numberOfVisibleLines: 32,
    primarySelectionIndex: 0,
    selections: new Uint32Array([0, 1, 1, 2]),
    undoStack: [],
  }

  expect(await HandleTab.handleTab(editor)).toMatchObject({
    lines: ['  one', '  two', 'three'],
  })
})

test('handleTab - no result inserts a tab', async () => {
  using extensionManagementWorkerRpc = ExtensionManagementWorker.registerMockRpc({
    'Extensions.executeLanguageProvider': () => ({ found: false }),
  })
  const editor = {
    decorations: [],
    invalidStartIndex: 0,
    lineCache: [],
    lines: ['a'],
    minLineY: 0,
    numberOfVisibleLines: 32,
    primarySelectionIndex: 0,
    selections: new Uint32Array([0, 0, 0, 0]),
    undoStack: [],
  }
  const newEditor = await HandleTab.handleTab(editor)
  expect(newEditor).toStrictEqual({
    ...editor,
    insertedText: '  ',
  })
  expect(mockEditorType.type).toHaveBeenCalledWith(editor, '  ')
  expect(extensionManagementWorkerRpc.invocations).toStrictEqual([
    [
      'Extensions.executeLanguageProvider',
      'tab completion',
      'provideTabCompletion',
      {
        documentId: undefined,
        languageId: undefined,
        text: 'a',
        uri: undefined,
      },
      0,
    ],
  ])
})

test('handleTab - no result inserts a tab character when configured', async () => {
  using extensionManagementWorkerRpc = ExtensionManagementWorker.registerMockRpc({
    'Extensions.executeLanguageProvider': () => ({ found: false }),
  })
  const editor = {
    decorations: [],
    insertSpaces: false,
    invalidStartIndex: 0,
    lineCache: [],
    lines: ['a'],
    minLineY: 0,
    numberOfVisibleLines: 32,
    primarySelectionIndex: 0,
    selections: new Uint32Array([0, 0, 0, 0]),
    tabSize: 2,
    undoStack: [],
  }

  const newEditor = await HandleTab.handleTab(editor)

  expect(newEditor).toStrictEqual({
    ...editor,
    insertedText: '\t',
  })
  expect(mockEditorType.type).toHaveBeenCalledWith(editor, '\t')
  expect(extensionManagementWorkerRpc.invocations).toHaveLength(1)
})

test('handleTab - provider error logs the error and inserts a tab', async () => {
  const error = new Error('HTML extension failed')
  const prettyError = {
    codeFrame: undefined,
    message: error.message,
    stack: error.stack,
  }
  using extensionManagementWorkerRpc = ExtensionManagementWorker.registerMockRpc({
    'Extensions.executeLanguageProvider': async () => {
      throw error
    },
  })
  using errorWorkerRpc = ErrorWorker.registerMockRpc({
    'Errors.prepare': async () => prettyError,
    'Errors.print': async () => undefined,
  })
  const editor = {
    lines: ['a'],
    selections: new Uint32Array([0, 0, 0, 0]),
  }

  const newEditor = await HandleTab.handleTab(editor)

  expect(newEditor).toStrictEqual({
    ...editor,
    insertedText: '  ',
  })
  expect(mockEditorType.type).toHaveBeenCalledWith(editor, '  ')
  expect(extensionManagementWorkerRpc.invocations).toHaveLength(1)
  expect(errorWorkerRpc.invocations).toStrictEqual([
    ['Errors.prepare', error],
    ['Errors.print', prettyError, 'Failed to execute tab completion provider: '],
  ])
})

test('handleTab - advances to the next snippet stop after typing at the current stop', async () => {
  const lines = ['<input type="text">']
  const editor = {
    lines,
    primarySelectionIndex: 0,
    selections: new Uint32Array([0, 17, 0, 17]),
    snippetTabStops: {
      active: { endOffset: 17, startOffset: 13 },
      lines,
      remaining: [{ endOffset: 19, startOffset: 19 }],
    },
  }
  const newEditor = await HandleTab.handleTab(editor)
  expect(newEditor.selections).toStrictEqual(new Uint32Array([0, 19, 0, 19]))
  expect(newEditor.snippetTabStops).toBeUndefined()
  expect(mockEditorType.type).not.toHaveBeenCalled()
})

test('handleTab - advances when the default text of the current stop is selected', async () => {
  const lines = ['add(a, b)']
  const editor = {
    lines,
    primarySelectionIndex: 0,
    selections: new Uint32Array([0, 4, 0, 5]),
    snippetTabStops: {
      active: { endOffset: 5, startOffset: 4 },
      lines,
      remaining: [{ endOffset: 8, startOffset: 7 }],
    },
  }
  const newEditor = await HandleTab.handleTab(editor)
  expect(newEditor.lines).toBe(lines)
  expect(newEditor.selections).toStrictEqual(new Uint32Array([0, 7, 0, 8]))
  expect(newEditor.snippetTabStops).toBeUndefined()
})

test.skip('handleTab - apply result', async () => {
  // Skipped: Cannot spy on ES module exports (read-only properties)
  const getTabCompletionSpy = jest.spyOn(TabCompletion, 'getTabCompletion').mockResolvedValue({
    deleted: 6,
    inserted: '<button>$0</button>',
    type: 2,
  })
  const editor = {
    decorations: [],
    invalidStartIndex: 0,
    lineCache: [],
    lines: ['button'],
    minLineY: 0,
    numberOfVisibleLines: 32,
    primarySelectionIndex: 0,
    selections: new Uint32Array([0, 0, 0, 0]),
    undoStack: [],
  }
  const newEditor = await HandleTab.handleTab(editor)
  // TODO
  expect(newEditor.lines).toStrictEqual(['<button></button>button'])
  getTabCompletionSpy.mockRestore()
})
