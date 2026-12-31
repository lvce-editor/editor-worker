import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.paste-text-over-whole-document'

export const test: Test = async ({ Command, Editor, FileSystem, Main, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  const filePath = `${tmpDir}/file1.txt`
  await FileSystem.writeFile(filePath, 'abc')
  await Workspace.setUri(tmpDir)
  await Main.openUri(filePath)
  await Command.execute('Editor.selectAll')
  await Editor.pasteText('new\ntext')
  await Editor.shouldHaveText('new\ntext')
}
