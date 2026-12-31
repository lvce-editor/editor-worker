import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.toggle-line-comment-skips-empty-line'

export const test: Test = async ({ Command, Editor, FileSystem, Main, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  const filePath = `${tmpDir}/file1.js`
  await FileSystem.writeFile(filePath, 'a\n\nb')
  await Workspace.setUri(tmpDir)
  await Main.openUri(filePath)
  await Command.execute('Editor.selectAll')
  await Editor.toggleLineComment()
  await Editor.shouldHaveText('// a\n\n// b')
}
