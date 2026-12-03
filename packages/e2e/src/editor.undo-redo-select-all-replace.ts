import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.undo-redo-select-all-replace'

// Requires the full editor fixture to open a document and dispatch its editor actions.
export const skip = 1

export const test: Test = async ({ Command, Editor, FileSystem, Main, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.writeFile(`${tmpDir}/file1.txt`, 'first\nsecond')
  await Workspace.setUri(tmpDir)
  await Main.openUri(`${tmpDir}/file1.txt`)
  await Command.execute('Editor.selectAll')
  await Editor.type('replacement')

  await Editor.undo()
  await Editor.redo()

  await Editor.shouldHaveText('replacement')
}
