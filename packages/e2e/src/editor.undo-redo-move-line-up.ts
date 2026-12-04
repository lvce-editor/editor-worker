import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.undo-redo-move-line-up'

export const test: Test = async ({ Command, Editor, FileSystem, Main, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.writeFile(`${tmpDir}/file1.txt`, 'one\ntwo\nthree')
  await Workspace.setUri(tmpDir)
  await Main.openUri(`${tmpDir}/file1.txt`)
  await Editor.setCursor(2, 0)
  await Command.execute('Editor.moveLineUp')

  await Command.execute('Editor.undo')
  await Command.execute('Editor.redo')

  await Editor.shouldHaveText('one\nthree\ntwo')
}
