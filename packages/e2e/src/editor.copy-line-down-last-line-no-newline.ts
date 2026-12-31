import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.copy-line-down-last-line-no-newline'

export const test: Test = async ({ Editor, FileSystem, Main, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  const filePath = `${tmpDir}/file1.txt`
  await FileSystem.writeFile(filePath, 'a\nb')
  await Workspace.setUri(tmpDir)
  await Main.openUri(filePath)
  await Editor.setCursor(1, 0)
  await Editor.copyLineDown()
  await Editor.shouldHaveText('a\nb\nb')
  await Editor.shouldHaveSelections(new Uint32Array([2, 0, 2, 0]))
}
