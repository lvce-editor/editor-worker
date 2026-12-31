import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.cursor-character-right-multi-cursor-line-end'

export const test: Test = async ({ Editor, FileSystem, Main, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  const filePath = `${tmpDir}/file1.txt`
  await FileSystem.writeFile(filePath, 'ab\ncd')
  await Workspace.setUri(tmpDir)
  await Main.openUri(filePath)
  await Editor.setSelections(new Uint32Array([0, 2, 0, 2, 1, 2, 1, 2]))
  await Editor.cursorCharacterRight()
  await Editor.shouldHaveSelections(new Uint32Array([1, 0, 1, 0, 1, 2, 1, 2]))
}
