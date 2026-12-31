import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.cursor-up-restores-column-after-empty-line'

export const test: Test = async ({ Editor, FileSystem, Main, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  const filePath = `${tmpDir}/file1.txt`
  await FileSystem.writeFile(filePath, 'abcdef\n\nxyz')
  await Workspace.setUri(tmpDir)
  await Main.openUri(filePath)
  await Editor.setCursor(2, 3)
  await Editor.cursorUp()
  await Editor.cursorUp()
  await Editor.shouldHaveSelections(new Uint32Array([0, 3, 0, 3]))
}
