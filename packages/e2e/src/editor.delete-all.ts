import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.delete-all'

// Requires the full editor fixture to open a document and dispatch its editor actions.
export const skip = 1

export const test: Test = async ({ Editor, FileSystem, Main, Workspace }) => {
  // arrange
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.writeFile(`${tmpDir}/file1.txt`, `first line\nsecond line\n`)
  await Workspace.setUri(tmpDir)
  await Main.openUri(`${tmpDir}/file1.txt`)
  await Editor.setCursor(1, 3)

  // act
  await Editor.deleteAll()

  // assert
  await Editor.shouldHaveText('')
}
