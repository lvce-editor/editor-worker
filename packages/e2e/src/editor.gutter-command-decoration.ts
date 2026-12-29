import type { Test } from '@lvce-editor/test-with-playwright'

// Enable after the @lvce-editor/api release that accepts `command` gutter decorations is installed in this package.
export const skip = 1

export const name = 'editor.gutter-command-decoration'

export const test: Test = async ({ Command, Editor, expect, Extension, FileSystem, Locator, Main, Settings, Workspace }) => {
  await Settings.update({ 'editor.lineNumbers': false })
  const tmpDir = await FileSystem.getTmpDir()
  const filePath = `${tmpDir}/gutter-command-decoration.txt`
  await FileSystem.writeFile(filePath, 'first\nsecond\nthird')
  await Extension.addWebExtension(import.meta.resolve('../fixtures/editor.gutter-command-decoration'))
  await Workspace.setUri(tmpDir)

  await Main.openUri(filePath)

  const commandButton = Locator('.EditorGutterDecorationCommand')
  await expect(commandButton).toHaveCount(1)
  await expect(commandButton).toHaveAttribute('title', 'Run build')
  await expect(commandButton).toHaveAttribute('data-row-index', '1')

  // The button's click handler: runs the command without moving the caret.
  await Editor.setCursor(0, 0)
  await Command.execute('Editor.runGutterDecorationCommand', '1', '0')
  await Editor.shouldHaveSelections(new Uint32Array([0, 0, 0, 0]))
  await expect(commandButton).toHaveCount(1)
}
