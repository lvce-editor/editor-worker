import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.cursor-character-right-crlf-line-break'

export const test: Test = async ({ Editor, FileSystem, Main, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  const filePath = `${tmpDir}/file1.txt`
  await FileSystem.writeFile(filePath, 'ab\r\ncd')
  await Workspace.setUri(tmpDir)
  await Main.openUri(filePath)
  await Editor.setCursor(0, 2)
  await Editor.cursorCharacterRight()
  await Editor.shouldHaveSelections(new Uint32Array([1, 0, 1, 0]))
}
