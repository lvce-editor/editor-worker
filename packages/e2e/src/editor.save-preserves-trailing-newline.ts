import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.save-preserves-trailing-newline'

export const test: Test = async ({ Editor, FileSystem, Main, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  const filePath = `${tmpDir}/file1.txt`
  await FileSystem.writeFile(filePath, 'abc\n')
  await Workspace.setUri(tmpDir)
  await Main.openUri(filePath)
  await Editor.setCursor(1, 0)
  await Editor.type('d')
  await Main.save()
  await FileSystem.shouldHaveFile(filePath, 'abc\nd')
}
