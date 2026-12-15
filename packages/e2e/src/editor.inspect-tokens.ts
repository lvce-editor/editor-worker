import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.inspect-tokens'

export const test: Test = async ({ Command, Editor, expect, FileSystem, Locator, Main, Workspace }) => {
  // arrange
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.writeFile(`${tmpDir}/file1.js`, 'const x = 1')
  await Workspace.setUri(tmpDir)
  await Main.openUri(`${tmpDir}/file1.js`)
  await Editor.setCursor(0, 2)

  // act
  await Command.execute('Editor.inspectTokens')

  // assert
  const message = Locator('.EditorMessageText')
  await expect(message).toContainText('"const"')
  await expect(message).toContainText('(columns 0-5, javascript)')
}
