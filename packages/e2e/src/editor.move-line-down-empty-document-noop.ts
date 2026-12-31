import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.move-line-down-empty-document-noop'

export const test: Test = async ({ Editor, FileSystem, Main, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  const filePath = `${tmpDir}/file1.txt`
  await FileSystem.writeFile(filePath, '')
  await Workspace.setUri(tmpDir)
  await Main.openUri(filePath)
  await Editor.moveLineDown()
  await Editor.shouldHaveText('')
}
