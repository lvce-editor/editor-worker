import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.document-highlights'

export const test: Test = async ({ Editor, expect, Extension, FileSystem, Locator, Main }) => {
  // arrange
  const url = import.meta.resolve('../fixtures/editor.document-highlights')
  await using _extension = await Extension.addWebExtension(url)
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.writeFile(`${tmpDir}/test.document-highlights-test`, '<div>\n  <span>text</span>\n</div>\n')
  await Main.openUri(`${tmpDir}/test.document-highlights-test`)
  const highlights = Locator('.EditorDocumentHighlight')

  // act
  await Editor.setCursor(0, 2)

  // assert
  await expect(highlights).toHaveCount(2)

  // act
  await Editor.setCursor(1, 4)

  // assert
  await expect(highlights).toHaveCount(2)

  // act
  await Editor.setCursor(1, 9)

  // assert
  await expect(highlights).toHaveCount(0)
}
