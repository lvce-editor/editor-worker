import { expect, jest, test } from '@jest/globals'

const scheduleDocumentAndCursorsSelections = jest.fn(
  async (editor: { readonly uid: number }, _changes: readonly unknown[], _options: { readonly selectionChanges?: Uint32Array | undefined }) => editor,
)

jest.unstable_mockModule('../src/parts/Editor/Editor.ts', () => ({
  scheduleDocumentAndCursorsSelections,
}))

const EditorCommandApplyEdit = await import('../src/parts/EditorCommand/EditorCommandApplyEdit.ts')

test('applyEdit schedules document changes without explicit selections', async () => {
  const editor = { uid: 1 }
  const changes = [{ inserted: ['value'] }]

  await EditorCommandApplyEdit.applyEdit(editor, changes)

  expect(scheduleDocumentAndCursorsSelections).toHaveBeenCalledWith(editor, changes, { selectionChanges: undefined })
})

test('applyEdit schedules document changes and explicit selections together', async () => {
  const editor = { uid: 1 }
  const changes = [{ inserted: ['value'] }]
  const selectionChanges = new Uint32Array([0, 0, 0, 5])

  await EditorCommandApplyEdit.applyEdit(editor, changes, selectionChanges)

  expect(scheduleDocumentAndCursorsSelections).toHaveBeenCalledWith(editor, changes, { selectionChanges })
})

test('applyEdit adds tab stops to the edited document', async () => {
  const lines = ['add(a)']
  const editor = { lines, uid: 1 }
  const tabStops = [
    { endOffset: 5, startOffset: 4 },
    { endOffset: 6, startOffset: 6 },
  ]

  const newEditor = await EditorCommandApplyEdit.applyEdit(editor, [{ inserted: lines }], new Uint32Array([0, 4, 0, 5]), tabStops)

  expect(newEditor).toStrictEqual({
    ...editor,
    snippetTabStops: { active: tabStops[0], lines, remaining: [tabStops[1]] },
  })
})
