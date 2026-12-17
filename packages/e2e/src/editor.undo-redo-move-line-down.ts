import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.undo-redo-move-line-down'

export const test: Test = async ({ Command, Editor, FileSystem, Main, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.writeFile(`${tmpDir}/file1.txt`, 'one\ntwo\nthree')
  await Workspace.setUri(tmpDir)
  await Main.openUri(`${tmpDir}/file1.txt`)
  await Editor.setCursor(0, 0)
  // eslint-disable-next-line e2e/prefer-typed-api -- pinned @lvce-editor/test-with-playwright does not type this fixture call
  await Command.execute('Editor.moveLineDown')

  await Command.execute('Editor.undo')
  await Command.execute('Editor.redo')

  await Editor.shouldHaveText('two\none\nthree')
}
