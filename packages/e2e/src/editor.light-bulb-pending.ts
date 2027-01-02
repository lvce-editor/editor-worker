import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.light-bulb-pending'

export const test: Test = async ({ Command, Editor, expect, Extension, FileSystem, Locator, Main, Settings, Workspace }) => {
  // arrange
  const tmpDir = await FileSystem.getTmpDir()
  const uri = `${tmpDir}/test.light-bulb-pending`
  await FileSystem.writeFile(uri, 'problem in this line')
  await using _extension = await Extension.addWebExtension(import.meta.resolve(`../fixtures/${name}`))
  await Workspace.setUri(tmpDir)
  await Settings.update({ 'editor.diagnostics': true })
  await Main.openUri(uri)
  const diagnostic = Locator('.Editor .Diagnostic')
  await expect(diagnostic).toHaveCount(1)

  // act: the code action provider does not answer while the cursor moves over the diagnostic
  await Editor.setCursor(0, 1)
  await Editor.cursorCharacterRight()
  await Editor.cursorCharacterRight()

  // assert
  await Editor.shouldHaveSelections(new Uint32Array([0, 3, 0, 3]))
  const lightBulb = Locator('.Editor .LineNumberLightBulb')
  await expect(lightBulb).toHaveCount(0)

  // act
  await Command.executeExtensionCommand('lightBulbPending.resolve')

  // assert
  await expect(lightBulb).toHaveCount(1)
  await Editor.shouldHaveSelections(new Uint32Array([0, 3, 0, 3]))
}
