import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.delete-character-right-crlf-join'

export const test: Test = async ({ Editor, FileSystem, Main, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  const filePath = `${tmpDir}/file1.txt`
  await FileSystem.writeFile(filePath, 'ab\r\ncd')
  await Workspace.setUri(tmpDir)
  await Main.openUri(filePath)
  await Editor.setCursor(0, 2)
  await Editor.deleteCharacterRight()
  await Editor.shouldHaveText('abcd')
}
