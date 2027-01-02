import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.code-lens-edit-scrolled'

export const test: Test = async ({ Command, Editor, expect, Extension, FileSystem, Locator, Main, Settings, Workspace }) => {
  // arrange
  await Settings.update({ 'editor.codeLens': true })
  const tmpDir = await FileSystem.getTmpDir()
  const uri = `${tmpDir}/hover-code-lens.json`
  const rows = Array.from({ length: 40 }, (_, index) => `  "key${index}": ${index},`)
  const content = `{\n${rows.join('\n')}\n  "last": true\n}`
  await FileSystem.writeFile(uri, content)
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/editor.hover-code-lens'))
  await Workspace.setUri(tmpDir)
  await Main.openUri(uri)
  await Command.execute('Editor.resize', { height: 200, width: 800, x: 0, y: 0 }, 10)
  const codeLens = Locator('.EditorCodeLenses')
  await expect(codeLens).toHaveCount(1)
  await expect(codeLens).toContainText('Hover Test Lens')
  await Editor.setCursor(3, 11)

  // act: the lens row is kept while the edit is pending, and the provider is queried after the delay
  await Editor.deleteCharacterLeft()

  // assert
  await Editor.shouldHaveText(content.replace('"key2": 2,', '"key2": ,'))
  await expect(codeLens).toHaveCount(1)
  await expect(codeLens).toContainText('Hover Test Lens')
}
