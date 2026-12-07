import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.code-lens-disable-extension'

export const test: Test = async ({ Command, expect, Extension, FileSystem, Locator, Main, Settings, Workspace }) => {
  await Settings.update({ 'editor.codeLens': true })
  const tmpDir = await FileSystem.getTmpDir()
  const filePath = `${tmpDir}/package.json`
  await FileSystem.writeFile(filePath, '{\n  "name": "sample"\n}')
  await Workspace.setUri(tmpDir)
  await Extension.addWebExtension(import.meta.resolve('../fixtures/editor.code-lens-disable'))

  await Main.openUri(filePath)

  const codeLens = Locator('.EditorCodeLenses')
  await expect(codeLens).toHaveCount(1)
  await expect(codeLens).toContainText('Disable Test Lens')

  await Command.execute('ExtensionManagement.disable', 'test.code-lens-disable')

  await expect(codeLens).toHaveCount(0)

  await Command.execute('ExtensionManagement.enable', 'test.code-lens-disable')

  await expect(codeLens).toHaveCount(1)
}
