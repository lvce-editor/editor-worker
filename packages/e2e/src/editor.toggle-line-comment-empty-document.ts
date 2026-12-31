import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.toggle-line-comment-empty-document'

export const test: Test = async ({ Editor, FileSystem, Main, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  const filePath = `${tmpDir}/file1.js`
  await FileSystem.writeFile(filePath, '')
  await Workspace.setUri(tmpDir)
  await Main.openUri(filePath)
  await Editor.setCursor(0, 0)
  await Editor.toggleLineComment()
  await Editor.shouldHaveText('')
}
