import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.code-lens-setting'

export const test: Test = async ({ expect, Extension, FileSystem, Locator, Main, Settings, Workspace }) => {
  // The legacy setting must not override an explicit editor.codeLens value.
  await Settings.update({ 'editor.codeLens': false, 'editor.extensionCodeLens': true })
  const tmpDir = await FileSystem.getTmpDir()
  const filePath = `${tmpDir}/package.json`
  await FileSystem.writeFile(filePath, '{\n  "name": "sample"\n}')
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/editor.code-lens-disable'))
  await Workspace.setUri(tmpDir)

  await Main.openUri(filePath)

  const codeLens = Locator('.EditorCodeLenses')
  await expect(codeLens).toHaveCount(0)

  await Settings.update({ 'editor.codeLens': true })
  await expect(codeLens).toHaveCount(1)
  await expect(codeLens).toContainText('Disable Test Lens')

  await Settings.update({ 'editor.codeLens': false })
  await expect(codeLens).toHaveCount(0)
}
