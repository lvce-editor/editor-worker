import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.save-after-select-all-delete'

export const test: Test = async ({ Command, Editor, FileSystem, Main, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  const filePath = `${tmpDir}/file1.txt`
  await FileSystem.writeFile(filePath, 'abc\ndef')
  await Workspace.setUri(tmpDir)
  await Main.openUri(filePath)
  await Command.execute('Editor.selectAll')
  await Editor.deleteCharacterLeft()
  await Main.save()
  await FileSystem.shouldHaveFile(filePath, '')
}
