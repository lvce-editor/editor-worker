import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.move-line-down-single-line-noop'

export const test: Test = async ({ Editor, FileSystem, Main, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  const filePath = `${tmpDir}/file1.txt`
  await FileSystem.writeFile(filePath, 'abc')
  await Workspace.setUri(tmpDir)
  await Main.openUri(filePath)
  await Editor.setCursor(0, 0)
  await Editor.moveLineDown()
  await Editor.shouldHaveText('abc')
}
