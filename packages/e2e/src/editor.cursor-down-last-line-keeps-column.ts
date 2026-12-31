import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.cursor-down-last-line-keeps-column'

export const test: Test = async ({ Editor, FileSystem, Main, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  const filePath = `${tmpDir}/file1.txt`
  await FileSystem.writeFile(filePath, 'abc\ndef')
  await Workspace.setUri(tmpDir)
  await Main.openUri(filePath)
  await Editor.setCursor(1, 2)
  await Editor.cursorDown()
  await Editor.shouldHaveSelections(new Uint32Array([1, 2, 1, 2]))
}
