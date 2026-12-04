import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.context-menu-go-to-type-definition'

// Requires the full editor fixture to open a document and dispatch its editor actions.
export const skip = 1

export const test: Test = async ({ ContextMenu, Editor, expect, FileSystem, Locator, Main, Workspace }) => {
  // arrange
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.writeFile(`${tmpDir}/file1.txt`, 'abc')
  await Workspace.setUri(tmpDir)
  await Main.openUri(`${tmpDir}/file1.txt`)

  // act
  await Editor.openEditorContextMenu()
  await ContextMenu.selectItem('Go to Type Definition')

  // assert
  const contextMenu = Locator('.ContextMenu')
  await expect(contextMenu).toBeHidden()
}
