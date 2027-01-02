import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.document-highlights-html'

export const test: Test = async ({ Editor, expect, Extension, FileSystem, Locator, Main }) => {
  // arrange
  const url = import.meta.resolve('../fixtures/editor.document-highlights-html')
  await using _extension = await Extension.addWebExtension(url)
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.writeFile(`${tmpDir}/test.html`, '<div>\n  <span>text</span>\n</div>')
  await Main.openUri(`${tmpDir}/test.html`)
  const highlights = Locator('.EditorDocumentHighlight')

  // act
  await Editor.setCursor(0, 2)

  // assert
  await expect(highlights).toHaveCount(2)

  // act
  await Editor.setCursor(1, 9)

  // assert
  await expect(highlights).toHaveCount(0)

  // act
  await Editor.setCursor(1, 16)

  // assert
  await expect(highlights).toHaveCount(2)
}
