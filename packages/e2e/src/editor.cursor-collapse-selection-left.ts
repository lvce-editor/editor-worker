import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.cursor-collapse-selection-left'

export const test: Test = async ({ Editor, FileSystem, Main, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  const filePath = `${tmpDir}/file1.txt`
  await FileSystem.writeFile(filePath, 'abc')
  await Workspace.setUri(tmpDir)
  await Main.openUri(filePath)
  await Editor.setSelections(new Uint32Array([0, 0, 0, 2]))
  await Editor.cursorCharacterLeft()
  await Editor.shouldHaveSelections(new Uint32Array([0, 0, 0, 0]))
}
