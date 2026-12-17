import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-reveal-from-tab-context-menu'

// Skip reason: this scenario requires the workspace explorer and main tab context menu integration.
export const skip = 1

export const test: Test = async ({ Command, ContextMenu, expect, Explorer, FileSystem, Locator, Main, Workspace }) => {
  // arrange
  const tmpDir = await FileSystem.getTmpDir()
  const firstFile = `${tmpDir}/a.txt`
  const secondFile = `${tmpDir}/b.txt`
  await FileSystem.writeFile(firstFile, 'content 1')
  await FileSystem.writeFile(secondFile, 'content 2')
  await Workspace.setUri(tmpDir)

  const firstTreeItem = Locator('.TreeItem[aria-label="a.txt"]')
  const secondTreeItem = Locator('.TreeItem[aria-label="b.txt"]')
  await expect(firstTreeItem).toBeVisible()
  await expect(secondTreeItem).toBeVisible()

  await Explorer.focusIndex(0)
  await expect(firstTreeItem).toHaveId('TreeItemActive')

  await Main.openUri(secondFile)
  const tab = Locator('.MainTab[title$="b.txt"]')
  await expect(tab).toBeVisible()

  // act
  // eslint-disable-next-line e2e/prefer-typed-api -- pinned @lvce-editor/test-with-playwright does not type this fixture call
  await Command.execute('Main.handleTabContextMenu', 0, 0, 0)
  const closeMenuItem = Locator('.Menu .MenuItem').nth(0)
  await expect(closeMenuItem).toContainText('Close')
  await ContextMenu.selectItem('Reveal in Explorer View')

  // assert
  await expect(secondTreeItem).toHaveId('TreeItemActive')
}
