import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.undo-redo-copy-line-up'

// Requires the full editor fixture to open a document and dispatch its editor actions.
export const skip = 1

export const test: Test = async ({ Editor, FileSystem, Main, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.writeFile(`${tmpDir}/file1.txt`, 'one\ntwo')
  await Workspace.setUri(tmpDir)
  await Main.openUri(`${tmpDir}/file1.txt`)
  await Editor.setCursor(1, 1)
  await Editor.copyLineUp()

  await Editor.undo()
  await Editor.redo()

  await Editor.shouldHaveText('one\ntwo\ntwo')
}
