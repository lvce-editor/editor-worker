import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.toggle-block-comment-command'

export const test: Test = async ({ Editor, FileSystem, Main, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.writeFile(`${tmpDir}/file.js`, 'const value = 1')
  await Workspace.setUri(tmpDir)
  await Main.openUri(`${tmpDir}/file.js`)
  await Editor.setCursor(0, 6)

  await Editor.toggleBlockComment()

  await Editor.shouldHaveText('/*const value = 1*/')
}
