import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'find-widget-replace-all'

// Requires the full editor fixture with the Find widget and its live match state.
export const skip = 1

export const test: Test = async ({ Command, Editor, FileSystem, Locator, Main, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.writeFile(`${tmpDir}/file1.txt`, 'alpha beta\nbeta gamma')
  await Workspace.setUri(tmpDir)
  await Main.openUri(`${tmpDir}/file1.txt`)

  await Editor.openFind()
  await Locator('.FindWidget .MultilineInputBox').type('beta')
  // eslint-disable-next-line e2e/prefer-typed-api -- pinned @lvce-editor/test-with-playwright does not type this fixture call
  await Command.execute('FindWidget.toggleReplace')
  await Locator('.FindWidgetReplace .MultilineInputBox').type('delta')
  // eslint-disable-next-line e2e/prefer-typed-api -- pinned @lvce-editor/test-with-playwright does not type this fixture call
  await Command.execute('FindWidget.replaceAll')

  await Editor.shouldHaveText('alpha delta\ndelta gamma')
}
