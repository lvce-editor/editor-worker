import { afterEach, beforeEach, expect, jest, test } from '@jest/globals'
import type { EditorState } from '../src/parts/State/State.ts'
import * as EditorDocuments from '../src/parts/EditorDocuments/EditorDocuments.ts'
import * as EditorStates from '../src/parts/EditorStates/EditorStates.ts'
import { emptyEditor } from '../src/parts/EmptyEditor/EmptyEditor.ts'

const uri = 'file:///test.txt'
const commits: EditorDocuments.DocumentCommit[] = []
const subscription = { dispose: () => {} }

beforeEach(() => {
  commits.length = 0
  subscription.dispose = EditorDocuments.subscribe((commit) => {
    commits.push(commit)
  })
})

afterEach(() => {
  subscription.dispose()
  EditorStates.clear()
})

const open = (uid: number, lines: readonly string[], options: Partial<EditorState> = {}): EditorState => {
  const editor = { ...emptyEditor, initial: false, lines, uid, uri, ...options }
  EditorStates.set(uid, editor, editor)
  return editor
}

const update = (uid: number, options: Partial<EditorState>): void => {
  const { newState, oldState } = EditorStates.get(uid)
  EditorStates.set(uid, oldState, { ...newState, ...options })
}

test('opening a document is not a text change', () => {
  open(1, [], { initial: true })
  expect(EditorDocuments.getVersion(1)).toBeUndefined()
  open(1, ['a'])
  expect(EditorDocuments.getVersion(1)).toBe(1)
  open(2, ['a'])
  expect(EditorDocuments.getVersion(2)).toBe(1)
  expect(commits).toStrictEqual([])
})

test('commits new text with the changes and the next version', () => {
  const editor = open(1, ['a'])
  const changes = [
    { deleted: [''], end: { columnIndex: 1, rowIndex: 0 }, inserted: ['b'], origin: 'editorType', start: { columnIndex: 1, rowIndex: 0 } },
  ]
  const newEditor = { ...editor, lines: ['ab'] }
  EditorStates.setText(editor, editor, newEditor, changes)
  expect(commits).toStrictEqual([{ applicationId: undefined, changes, newLines: ['ab'], oldLines: ['a'], uri, version: 2 }])
  expect(commits[0].changes).toBe(changes)
})

test('other updates and equal lines keep the version', () => {
  open(1, ['a'])
  update(1, { deltaY: 20, selections: new Uint32Array([0, 1, 0, 1]), widgets: [{}] })
  update(1, { endOfLine: 'crlf', lines: ['a'] })
  expect(EditorDocuments.getVersion(1)).toBe(1)
  expect(commits).toStrictEqual([])
})

test('copying the text to another editor is not a second change', () => {
  open(1, ['a'])
  open(2, ['a'])
  const lines = ['b']
  update(1, { lines })
  // The second editor still has the previous text. Storing its other state does not restore that text.
  update(2, { deltaY: 20 })
  update(2, { lines })
  expect(commits.map((commit) => commit.version)).toStrictEqual([2])
  expect(EditorDocuments.getVersion(1)).toBe(2)
  expect(EditorDocuments.getVersion(2)).toBe(2)
})

test('ignores changes that were made to other text', () => {
  const editor = open(1, ['a'])
  update(1, { lines: ['a', 'b'] })
  const staleChanges = [
    { deleted: ['a'], end: { columnIndex: 1, rowIndex: 0 }, inserted: ['c'], origin: 'format', start: { columnIndex: 0, rowIndex: 0 } },
  ]
  EditorStates.setText(editor, editor, { ...editor, lines: ['c'] }, staleChanges)
  expect(commits[1]).toMatchObject({ changes: [{ deleted: ['a', 'b'], inserted: ['c'] }], version: 3 })
})

test('applications and editors without uri have their own documents', () => {
  open(1, ['a'], { applicationId: 'left' })
  open(2, ['a'], { applicationId: 'right' })
  open(3, ['a'], { uri: '' })
  open(4, ['a'], { uri: '' })
  update(1, { lines: ['b'] })
  update(3, { lines: ['b'] })
  expect([1, 2, 3, 4].map(EditorDocuments.getVersion)).toStrictEqual([2, 1, 2, 1])
})

test('a document is released when its last editor is closed', () => {
  open(1, ['a'])
  open(2, ['a'])
  update(1, { lines: ['b'] })
  EditorStates.dispose(1)
  expect(EditorDocuments.getVersion(1)).toBeUndefined()
  expect(EditorDocuments.getVersion(2)).toBe(2)
  EditorStates.dispose(2)
  open(3, ['c'])
  expect(EditorDocuments.getVersion(3)).toBe(1)
})

test('a late update of a closed editor does not open its document again', () => {
  const lifecycle = { disposed: false }
  const editor = open(1, ['a'], { lifecycle })
  lifecycle.disposed = true
  EditorStates.dispose(1)
  EditorStates.setText(editor, editor, { ...editor, lines: ['b'] }, [])
  expect(EditorStates.get(1)).toBeUndefined()
  EditorStates.set(1, editor, { ...editor, lines: ['b'] })
  expect(EditorDocuments.getVersion(1)).toBeUndefined()
  expect(commits).toStrictEqual([])
})

test('a renamed document keeps its version', () => {
  open(1, ['a'])
  open(2, ['a'])
  update(1, { lines: ['b'] })
  update(2, { lines: EditorStates.get(1).newState.lines })
  update(1, { uri: 'file:///renamed.txt' })
  update(2, { uri: 'file:///renamed.txt' })
  expect(EditorDocuments.getVersion(1)).toBe(2)
  update(2, { lines: ['c'] })
  expect(EditorDocuments.getVersion(1)).toBe(3)
  expect(commits.map((commit) => commit.uri)).toStrictEqual([uri, 'file:///renamed.txt'])
})

test('listeners get commits in order, also when a listener changes text or fails', () => {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {})
  open(1, ['a'])
  const unsubscribeFirst = EditorDocuments.subscribe((commit) => {
    if (commit.version !== 2) {
      return
    }
    update(1, { lines: ['c'] })
    throw new Error('oops')
  })
  const received: unknown[] = []
  const unsubscribeLast = EditorDocuments.subscribe((commit) => {
    received.push([commit.version, ...commit.oldLines, ...commit.newLines])
  })
  update(1, { lines: ['b'] })
  expect(received).toStrictEqual([
    [2, 'a', 'b'],
    [3, 'b', 'c'],
  ])
  expect(warn).toHaveBeenCalledTimes(1)
  unsubscribeFirst()
  unsubscribeLast()
  update(1, { lines: ['d'] })
  expect(received).toHaveLength(2)
  expect(commits.map((commit) => commit.version)).toStrictEqual([2, 3, 4])
  warn.mockRestore()
})
