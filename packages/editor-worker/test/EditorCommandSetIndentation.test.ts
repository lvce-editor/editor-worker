import { expect, test } from '@jest/globals'
import { setIndentation } from '../src/parts/EditorCommand/EditorCommandSetIndentation.ts'

test('setIndentation changes the indentation mode', () => {
  const editor = { focused: false, insertSpaces: true }
  expect(setIndentation(editor, false)).toStrictEqual({ detectedIndentation: { insertSpaces: false }, focused: true, insertSpaces: false })
})

test('setIndentation keeps the detected tab size', () => {
  const editor = { detectedIndentation: { tabSize: 4 }, focused: false, insertSpaces: true }
  expect(setIndentation(editor, false)).toStrictEqual({
    detectedIndentation: { insertSpaces: false, tabSize: 4 },
    focused: true,
    insertSpaces: false,
  })
})

test('setIndentation preserves the editor when unchanged', () => {
  const editor = { insertSpaces: true }
  expect(setIndentation(editor, true)).toBe(editor)
})
