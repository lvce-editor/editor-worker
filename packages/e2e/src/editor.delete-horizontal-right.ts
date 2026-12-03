import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.delete-horizontal-right'

// Requires the full editor fixture to open a document and dispatch its editor actions.
export const skip = 1

export const test: Test = async ({ Editor, FileSystem, Main, Workspace }) => {
  // arrange
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.writeFile(`${tmpDir}/file1.txt`, `abc`)
  await Workspace.setUri(tmpDir)
  await Main.openUri(`${tmpDir}/file1.txt`)
  await Editor.setCursor(0, 1)

  // act
  await Editor.deleteHorizontalRight()

  // assert
  await Editor.shouldHaveText('ac')
}
