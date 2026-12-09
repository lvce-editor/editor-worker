import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.toggle-breadcrumbs-quick-pick'

export const test: Test = async ({ expect, FileSystem, Locator, Main, QuickPick, Settings, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  const uri = `${tmpDir}/file.ts`
  await FileSystem.writeFile(uri, 'const value = 1')
  await Settings.update({ 'breadcrumbs.enabled': false })
  await Workspace.setUri(tmpDir)
  await Main.openUri(uri)

  const breadcrumbs = Locator('.EditorBreadcrumbs')
  const breadcrumb = Locator('.EditorBreadcrumb')
  await expect(breadcrumbs).toHaveCount(0)

  await QuickPick.open()
  await QuickPick.selectItem('View: Toggle Breadcrumbs')

  await expect(breadcrumbs).toHaveCount(1)
  await expect(breadcrumb).toHaveCount(1)

  await QuickPick.open()
  await QuickPick.selectItem('View: Toggle Breadcrumbs')

  await expect(breadcrumbs).toHaveCount(0)
}
