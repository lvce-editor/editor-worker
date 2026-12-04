import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.select-word'

// Requires the full editor fixture to open a document and dispatch its editor actions.
export const skip = 1

export const test: Test = async ({ Editor, FileSystem, Main, Workspace }) => {
  // arrange
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.writeFile(`${tmpDir}/file1.txt`, `command_exists\n`)
  await Workspace.setUri(tmpDir)
  await Main.openUri(`${tmpDir}/file1.txt`)
  await Editor.setCursor(0, 8)

  // act
  await Editor.selectNextOccurrence()

  // assert
  await Editor.shouldHaveSelections(new Uint32Array([0, 0, 0, 14])) //TODO
}
