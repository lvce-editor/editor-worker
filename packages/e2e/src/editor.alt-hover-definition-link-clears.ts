import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.alt-hover-definition-link-clears'

export const test: Test = async ({ Command, expect, Extension, FileSystem, Locator, Main }) => {
  // arrange
  const extensionUrl = import.meta.resolve('../fixtures/editor.alt-hover-definition-link')
  await using _extension = await Extension.addWebExtension(extensionUrl)
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.writeFile(`${tmpDir}/test.dlt`, 'target\ndefinition')
  await Main.openUri(`${tmpDir}/test.dlt`)
  await Command.execute('Editor.handleMouseMove', 0, 0, true)
  const definitionLink = Locator('.Token.EditorGoToDefinitionLink')
  await expect(definitionLink).toBeVisible()

  // act
  await Command.execute('Editor.handleKeyUp', 'Alt')

  // assert
  await expect(definitionLink).toBeHidden()
}
