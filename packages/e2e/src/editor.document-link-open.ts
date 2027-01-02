import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.document-link-open'

export const test: Test = async ({ Command, Editor, expect, Extension, FileSystem, Locator, Main }) => {
  // arrange
  const extensionUrl = import.meta.resolve('../fixtures/editor.document-link-open')
  await using _extension = await Extension.addWebExtension(extensionUrl)
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.writeFile(`${tmpDir}/other.txt`, 'other file')
  await FileSystem.writeFile(`${tmpDir}/test.dlink`, 'other.txt is linked')
  await Main.openUri(`${tmpDir}/test.dlink`)
  const link = Locator('.Token.Link')
  await expect(link).toHaveText('other.txt')

  // act
  await Command.execute('Editor.handleMouseDown', 0, true, false, 0, 0, 1)

  // assert
  const selectedTab = Locator('.MainTab.MainTabSelected[title$="other.txt"]')
  await expect(selectedTab).toBeVisible()
  await Editor.shouldHaveText('other file')
}
