import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.delete-character-left-cjk'

export const test: Test = async ({ Editor, FileSystem, Main, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  const filePath = `${tmpDir}/file1.txt`
  await FileSystem.writeFile(filePath, '中文')
  await Workspace.setUri(tmpDir)
  await Main.openUri(filePath)
  await Editor.setCursor(0, 1)
  await Editor.deleteCharacterLeft()
  await Editor.shouldHaveText('文')
}
