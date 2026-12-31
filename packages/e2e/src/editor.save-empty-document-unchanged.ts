import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.save-empty-document-unchanged'

export const test: Test = async ({ FileSystem, Main, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  const filePath = `${tmpDir}/file1.txt`
  await FileSystem.writeFile(filePath, '')
  await Workspace.setUri(tmpDir)
  await Main.openUri(filePath)
  await Main.save()
  await FileSystem.shouldHaveFile(filePath, '')
}
