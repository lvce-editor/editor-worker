import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.cursor-character-left-multi-cursor-line-start'

export const test: Test = async ({ Editor, FileSystem, Main, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  const filePath = `${tmpDir}/file1.txt`
  await FileSystem.writeFile(filePath, 'ab\ncd')
  await Workspace.setUri(tmpDir)
  await Main.openUri(filePath)
  await Editor.setSelections(new Uint32Array([0, 0, 0, 0, 1, 0, 1, 0]))
  await Editor.cursorCharacterLeft()
  await Editor.shouldHaveSelections(new Uint32Array([0, 0, 0, 0, 0, 2, 0, 2]))
}
