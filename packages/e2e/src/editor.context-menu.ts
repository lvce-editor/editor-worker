import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.context-menu'

// Requires the full editor fixture to open a document and dispatch its editor actions.
export const skip = 1

export const test: Test = async ({ Editor, expect, FileSystem, Locator, Main, Workspace }) => {
  // arrange
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.writeFile(`${tmpDir}/file1.xyz`, 'content 1')
  await Workspace.setUri(tmpDir)
  await Main.openUri(`${tmpDir}/file1.xyz`)
  await Editor.setCursor(0, 0)

  // act
  await Editor.openContextMenu()

  // assert
  const menu = Locator('.Menu')
  await expect(menu).toBeVisible()
}
