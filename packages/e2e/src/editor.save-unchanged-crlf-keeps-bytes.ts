import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.save-unchanged-crlf-keeps-bytes'

export const test: Test = async ({ FileSystem, Main, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  const filePath = `${tmpDir}/file1.txt`
  await FileSystem.writeFile(filePath, 'a\r\nb')
  await Workspace.setUri(tmpDir)
  await Main.openUri(filePath)
  await Main.save()
  await FileSystem.shouldHaveFile(filePath, 'a\r\nb')
}
