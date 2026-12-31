import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.save-after-paste-multiline'

export const test: Test = async ({ Editor, FileSystem, Main, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  const filePath = `${tmpDir}/file1.txt`
  await FileSystem.writeFile(filePath, 'x')
  await Workspace.setUri(tmpDir)
  await Main.openUri(filePath)
  await Editor.setCursor(0, 1)
  await Editor.pasteText('\ny')
  await Main.save()
  await FileSystem.shouldHaveFile(filePath, 'x\ny')
}
