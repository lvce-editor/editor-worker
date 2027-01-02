import { afterEach, expect, jest, test } from '@jest/globals'

const invoke = jest.fn<(...args: readonly unknown[]) => Promise<unknown>>()
const readFile = jest.fn<(...args: readonly unknown[]) => Promise<string>>()
const scheduleDocumentAndCursorsSelections = jest.fn<(editor: any, changes: readonly any[]) => Promise<any>>()

jest.unstable_mockModule('@lvce-editor/rpc-registry', () => ({
  RendererWorker: {
    invoke,
  },
}))

jest.unstable_mockModule('../src/parts/FileSystemWorker/FileSystemWorker.ts', () => ({ invoke: readFile }))

jest.unstable_mockModule('../src/parts/Editor/Editor.ts', () => ({
  scheduleDocumentAndCursorsSelections,
}))

jest.unstable_mockModule('../src/parts/WrapCommands/WrapCommands.ts', () => ({
  wrapCommand: (fn: any) => (uid: number, changes: any) => fn(EditorStates.get(uid).newState, changes),
}))

const EditorCommandApplyWorkspaceEdit = await import('../src/parts/EditorCommand/EditorCommandApplyWorkspaceEdit.ts')
const EditorStates = await import('../src/parts/EditorStates/EditorStates.ts')
const TextDocument = await import('../src/parts/TextDocument/TextDocument.ts')

afterEach(() => {
  invoke.mockReset()
  readFile.mockReset()
  scheduleDocumentAndCursorsSelections.mockReset()
  for (const key of EditorStates.getKeys()) {
    EditorStates.dispose(Number(key))
  }
})

test('applyEditsToText applies offset edits without shifting later edits', () => {
  const text = 'const oldName = oldName'
  const edits = [
    {
      deleted: 7,
      inserted: 'newName',
      offset: 6,
    },
    {
      deleted: 7,
      inserted: 'newName',
      offset: 16,
    },
  ]

  expect(EditorCommandApplyWorkspaceEdit.applyEditsToText(text, edits)).toBe('const newName = newName')
})

test.each([
  { edits: [{ deleted: 0, inserted: 'x\ny', offset: 1 }], lines: ['ax', 'yb', 'cd', 'ef', 'gh'], name: 'multi-line insertion' },
  {
    edits: [
      { deleted: 3, inserted: '', offset: 1 },
      { deleted: 2, inserted: 'Z', offset: 7 },
    ],
    lines: ['ad', 'eZgh'],
    name: 'multi-line deletion before another edit',
  },
  {
    edits: [
      { deleted: 0, inserted: '1', offset: 0 },
      { deleted: 0, inserted: '2', offset: 0 },
    ],
    lines: ['21ab', 'cd', 'ef', 'gh'],
    name: 'insertions at the same offset',
  },
])('getTextChanges gives the same text as applyEditsToText: $name', ({ edits, lines }) => {
  const editor = { lines: ['ab', 'cd', 'ef', 'gh'], numberOfVisibleLines: 10 }
  const changes = EditorCommandApplyWorkspaceEdit.getTextChanges(editor, edits)
  expect(TextDocument.applyEdits(editor, changes)).toStrictEqual(lines)
  expect(EditorCommandApplyWorkspaceEdit.applyEditsToText(editor.lines.join('\n'), edits)).toBe(lines.join('\n'))
})

test('applyWorkspaceEdit applies all edits for the current editor', async () => {
  const editor = {
    initial: false,
    lines: ['const oldName = oldName'],
    uid: 1,
    uri: 'file:///current.ts',
  }
  const updatedEditor = {
    ...editor,
    lines: ['const newName = newName'],
  }
  scheduleDocumentAndCursorsSelections.mockResolvedValue(updatedEditor)

  const result = await EditorCommandApplyWorkspaceEdit.applyWorkspaceEdit(editor, [
    {
      edits: [
        {
          deleted: 7,
          inserted: 'newName',
          offset: 6,
        },
      ],
      uri: editor.uri,
    },
    {
      edits: [
        {
          deleted: 7,
          inserted: 'newName',
          offset: 16,
        },
      ],
      uri: editor.uri,
    },
  ])

  expect(result).toBe(updatedEditor)
  expect(scheduleDocumentAndCursorsSelections).toHaveBeenCalledTimes(1)
  expect(scheduleDocumentAndCursorsSelections).toHaveBeenCalledWith(editor, [
    {
      deleted: ['oldName'],
      end: {
        columnIndex: 13,
        rowIndex: 0,
      },
      inserted: ['newName'],
      origin: 'rename',
      start: {
        columnIndex: 6,
        rowIndex: 0,
      },
    },
    {
      deleted: ['oldName'],
      end: {
        columnIndex: 23,
        rowIndex: 0,
      },
      inserted: ['newName'],
      origin: 'rename',
      start: {
        columnIndex: 16,
        rowIndex: 0,
      },
    },
  ])
})

test('applyWorkspaceEdit updates closed files on disk', async () => {
  const editor = {
    initial: false,
    lines: ['oldName'],
    uid: 1,
    uri: 'file:///current.ts',
  }
  readFile.mockResolvedValue('export const oldName = 1')

  const result = await EditorCommandApplyWorkspaceEdit.applyWorkspaceEdit(editor, [
    {
      edits: [
        {
          deleted: 7,
          inserted: 'newName',
          offset: 13,
        },
      ],
      uri: 'file:///target.ts',
    },
  ])

  expect(result).toBe(editor)
  expect(readFile).toHaveBeenCalledWith('FileSystem.readFile', 'file:///target.ts')
  expect(invoke).toHaveBeenCalledWith('FileSystem.writeFile', 'file:///target.ts', 'export const newName = 1')
})

test('applyWorkspaceEdit updates another open editor without writing it to disk', async () => {
  const currentEditor = {
    initial: false,
    lines: ['oldName'],
    uid: 1,
    uri: 'file:///current.ts',
  }
  const otherEditor = {
    initial: false,
    lines: ['export const oldName = 1'],
    uid: 2,
    uri: 'file:///target.ts',
  }
  EditorStates.set(otherEditor.uid, otherEditor as any, otherEditor as any)
  scheduleDocumentAndCursorsSelections.mockResolvedValue({
    ...otherEditor,
    lines: ['export const newName = 1'],
  })

  const result = await EditorCommandApplyWorkspaceEdit.applyWorkspaceEdit(currentEditor, [
    {
      edits: [
        {
          deleted: 7,
          inserted: 'newName',
          offset: 13,
        },
      ],
      uri: otherEditor.uri,
    },
  ])

  expect(result).toBe(currentEditor)
  expect(scheduleDocumentAndCursorsSelections).toHaveBeenCalledWith(otherEditor, [
    {
      deleted: ['oldName'],
      end: {
        columnIndex: 20,
        rowIndex: 0,
      },
      inserted: ['newName'],
      origin: 'rename',
      start: {
        columnIndex: 13,
        rowIndex: 0,
      },
    },
  ])
  expect(readFile).not.toHaveBeenCalled()
  expect(invoke).toHaveBeenCalledWith('Editor.renderPending', otherEditor.uid)
})

test('applyWorkspaceEdit leaves editors in other applications untouched', async () => {
  const currentEditor = {
    applicationId: 'left-group',
    initial: false,
    lines: ['oldName()'],
    uid: 1,
    uri: 'file:///workspace/src/importer.ts',
    workspaceUri: 'file:///workspace',
  }
  const otherEditor = {
    applicationId: 'right-group',
    initial: false,
    lines: ['export const oldName = 1'],
    uid: 2,
    uri: 'file:///workspace/src/exporter.ts',
    workspaceUri: 'file:///workspace',
  }
  EditorStates.set(otherEditor.uid, otherEditor as any, otherEditor as any)
  scheduleDocumentAndCursorsSelections.mockResolvedValue({
    ...otherEditor,
    lines: ['export const newName = 1'],
  })

  readFile.mockResolvedValue('export const oldName = 1')
  const result = await EditorCommandApplyWorkspaceEdit.applyWorkspaceEdit(currentEditor, [
    {
      edits: [
        {
          deleted: 7,
          inserted: 'newName',
          offset: 13,
        },
      ],
      uri: otherEditor.uri,
    },
  ])

  expect(result).toBe(currentEditor)
  expect(scheduleDocumentAndCursorsSelections).not.toHaveBeenCalled()
  expect(invoke).not.toHaveBeenCalledWith('Editor.renderPending', otherEditor.uid)
  expect(readFile).toHaveBeenCalledWith('ApplicationFileSystem.execute', 'left-group', 'readFile', otherEditor.uri)
})
