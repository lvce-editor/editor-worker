import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.select-all-then-delete-empties-document'

export const test: Test = async ({ Command, Editor, FileSystem, Main, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  const filePath = `${tmpDir}/file1.txt`
  await FileSystem.writeFile(filePath, 'abc\ndef')
  await Workspace.setUri(tmpDir)
  await Main.openUri(filePath)
  await Command.execute('Editor.selectAll')
  await Editor.deleteCharacterLeft()
  await Editor.shouldHaveText('')
}
