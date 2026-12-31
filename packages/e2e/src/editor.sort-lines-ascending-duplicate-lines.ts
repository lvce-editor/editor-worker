import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.sort-lines-ascending-duplicate-lines'

export const test: Test = async ({ Command, Editor, FileSystem, Main, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  const filePath = `${tmpDir}/file1.txt`
  await FileSystem.writeFile(filePath, 'b\na\nb\na')
  await Workspace.setUri(tmpDir)
  await Main.openUri(filePath)
  await Command.execute('Editor.selectAll')
  await Editor.sortLinesAscending()
  await Editor.shouldHaveText('a\na\nb\nb')
}
