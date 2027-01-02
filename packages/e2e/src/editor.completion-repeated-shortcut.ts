import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.completion-repeated-shortcut'

export const test: Test = async ({ Command, Editor, expect, Extension, FileSystem, KeyBoard, Locator, Main, Workspace }) => {
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/editor.completion-one-result'))
  const tmpDir = await FileSystem.getTmpDir()
  const file = `${tmpDir}/file.xyz`
  await FileSystem.writeFile(file, '')
  await Workspace.setUri(tmpDir)
  await Main.openUri(file)
  await Editor.setCursor(0, 0)
  const editorInput = Locator('.EditorInput textarea')
  await expect(editorInput).toBeFocused()

  const completions = Locator('.EditorCompletion')
  const item = Locator('.EditorCompletionItemFocused')
  await KeyBoard.press('Control+Space')
  await expect(completions).toBeVisible()
  await expect(item).toHaveText('test')

  const control = 1 << 11
  const space = 9
  // Await the shortcut dispatch so a rejected worker command fails the test.
  await Command.execute('KeyBindings.handleKeyBinding', control | space)
  await Command.execute('KeyBindings.handleKeyBinding', control | space)
  await KeyBoard.press('Enter')
  await expect(completions).toBeHidden()
  await Editor.shouldHaveText('test')
  const errorDialog = Locator('.DialogMessage')
  await expect(errorDialog).toBeHidden()
}
