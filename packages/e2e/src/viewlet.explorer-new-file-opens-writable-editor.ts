import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-new-file-opens-writable-editor'

// Requires the full editor fixture to open a document and dispatch its editor actions.
export const skip = 1

export const test: Test = async ({ Editor, expect, Explorer, FileSystem, KeyBoard, Locator, Main, SideBar, Workspace }) => {
  // arrange
  await SideBar.hide()
  await SideBar.open('Explorer')
  await SideBar.open('Explorer')
  const tmpDir = await FileSystem.getTmpDir()
  const filePath = `${tmpDir}/created.txt`
  await Workspace.setUri(tmpDir)

  // act
  await Explorer.newFile()
  await Explorer.updateEditingValue('created.txt')
  await Explorer.acceptEdit()

  // assert
  const tab = Locator('.MainTab[title$="created.txt"]')
  const editorInput = Locator('.EditorInput textarea')
  await expect(tab).toBeVisible()
  // TODO
  await expect(editorInput).toBeFocused()

  for (const key of 'hello') {
    await KeyBoard.press(key)
  }
  await Editor.shouldHaveText('hello')

  await Main.save()
  await FileSystem.shouldHaveFile(filePath, 'hello')
}
