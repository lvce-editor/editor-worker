import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.alt-hover-url-whole-link'

export const test: Test = async ({ Command, expect, Extension, FileSystem, Locator, Main }) => {
  // arrange
  const extensionUrl = import.meta.resolve('../fixtures/editor.alt-hover-definition-link')
  await using _extension = await Extension.addWebExtension(extensionUrl)
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.writeFile(`${tmpDir}/test.dlt`, 'https://example.com')
  await Main.openUri(`${tmpDir}/test.dlt`)

  // act
  await Command.execute('Editor.handleMouseMove', 0, 0, true)

  // assert
  const definitionLink = Locator('.Token.EditorGoToDefinitionLink')
  await expect(definitionLink).toHaveText('https://example.com')

  // act
  await Command.execute('Editor.handleMouseMove', 0, 0, false)

  // assert
  await expect(definitionLink).toBeHidden()
  const urlLink = Locator('.Token.Link')
  await expect(urlLink).toHaveText('https://example.com')
}
