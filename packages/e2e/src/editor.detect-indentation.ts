import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.detect-indentation'

export const test: Test = async ({ Command, Editor, FileSystem, Main, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  const filePath = `${tmpDir}/main.py`
  await FileSystem.writeFile(filePath, 'if x:\n    y')
  await Workspace.setUri(tmpDir)
  await Main.openUri(filePath)

  // The file is indented with four spaces, so Tab inserts four spaces instead of the default tab size of two.
  await Editor.setCursor(1, 0)
  // eslint-disable-next-line e2e/prefer-typed-api -- pinned @lvce-editor/test-with-playwright does not type this fixture call
  await Command.execute('Editor.handleTab')

  await Editor.shouldHaveText('if x:\n        y')
}
