import { expect, jest, test } from '@jest/globals'

const scheduleDocumentAndCursorsSelections = jest.fn(async (editor: any, _changes: readonly any[], { selectionChanges }: any) => ({
  ...editor,
  selections: selectionChanges,
}))
const scheduleSelections = jest.fn((editor: any, selections: Uint32Array) => ({ ...editor, selections, snippetTabStops: undefined }))

jest.unstable_mockModule('../src/parts/Editor/Editor.ts', () => ({
  scheduleDocumentAndCursorsSelections,
  scheduleSelections,
}))

const { typeWithAutoClosingEndBracket } = await import('../src/parts/EditorCommand/EditorCommandTypeWithAutoClosingEndBracket.ts')
const { typeWithAutoClosingQuote } = await import('../src/parts/EditorCommand/EditorCommandTypeWithAutoClosingQuote.ts')

test('typing a quote over a selection moves the cursor between the quotes', async () => {
  const editor = { lines: ['add(first)'], selections: new Uint32Array([0, 4, 0, 9]) }
  const newEditor = await typeWithAutoClosingQuote(editor, '"')
  expect(newEditor.selections).toStrictEqual(new Uint32Array([0, 5, 0, 5]))
})

test('typing over a closing bracket keeps the tab stops', async () => {
  const lines = ['add(x())']
  const snippetTabStops = { active: { endOffset: 7, startOffset: 4 }, lines, remaining: [{ endOffset: 8, startOffset: 8 }] }
  const editor = { autoClosingRanges: [0, 6, 0, 6], lines, selections: new Uint32Array([0, 6, 0, 6]), snippetTabStops }
  const newEditor = await typeWithAutoClosingEndBracket(editor, ')')
  expect(newEditor.selections).toStrictEqual(new Uint32Array([0, 7, 0, 7]))
  expect(newEditor.snippetTabStops).toBe(snippetTabStops)
})
