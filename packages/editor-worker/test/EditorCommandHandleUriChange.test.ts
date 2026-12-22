import { expect, test } from '@jest/globals'
import { handleUriChange } from '../src/parts/EditorCommand/EditorCommandHandleUriChange.ts'

test('handleUriChange retargets the editor without changing content', async () => {
  const editor = {
    id: 42,
    languageId: 'plaintext',
    lines: ['hello', 'world'],
    modified: true,
    uri: '/test/original.txt',
  }

  const result = await handleUriChange(editor as any, '/test/renamed.txt')

  expect(result).toStrictEqual({
    ...editor,
    uri: '/test/renamed.txt',
  })
})

test('handleUriChange clears an explicit language mode when changing files', async () => {
  const editor = {
    explicitLanguageId: 'javascript',
    languageId: 'javascript',
    uri: '/test/original.txt',
  }

  const result = await handleUriChange(editor as any, '/test/renamed.txt')

  expect(result.explicitLanguageId).toBeUndefined()
})
