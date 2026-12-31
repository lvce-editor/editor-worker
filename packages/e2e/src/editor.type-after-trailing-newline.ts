import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.type-after-trailing-newline'

export const test: Test = async ({ Editor, FileSystem, Main, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  const filePath = `${tmpDir}/file1.txt`
  await FileSystem.writeFile(filePath, 'abc\n')
  await Workspace.setUri(tmpDir)
  await Main.openUri(filePath)
  await Editor.setCursor(1, 0)
  await Editor.type('d')
  await Editor.shouldHaveText('abc\nd')
}
