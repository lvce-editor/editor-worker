import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.undo-redo-insert-line-break'

// Requires the full editor fixture to open a document and dispatch its editor actions.
export const skip = 1

export const test: Test = async ({ Editor, FileSystem, Main, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.writeFile(`${tmpDir}/file1.txt`, 'abcd')
  await Workspace.setUri(tmpDir)
  await Main.openUri(`${tmpDir}/file1.txt`)
  await Editor.setCursor(0, 2)
  await Editor.insertLineBreak()

  await Editor.undo()
  await Editor.redo()

  await Editor.shouldHaveText('ab\ncd')
}
