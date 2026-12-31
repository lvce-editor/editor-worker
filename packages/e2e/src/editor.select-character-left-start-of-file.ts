import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.select-character-left-start-of-file'

export const test: Test = async ({ Editor, FileSystem, Main, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  const filePath = `${tmpDir}/file1.txt`
  await FileSystem.writeFile(filePath, 'abc')
  await Workspace.setUri(tmpDir)
  await Main.openUri(filePath)
  await Editor.setCursor(0, 0)
  await Editor.selectCharacterLeft()
  await Editor.shouldHaveSelections(new Uint32Array([0, 0, 0, 0]))
}
