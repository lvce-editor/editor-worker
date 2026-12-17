import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.undo-redo-sort-lines-ascending'

// Requires the full editor fixture to open a document and dispatch its editor actions.
export const skip = 1

export const test: Test = async ({ Command, Editor, FileSystem, Main, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.writeFile(`${tmpDir}/file1.txt`, 'gamma\nalpha\nbeta')
  await Workspace.setUri(tmpDir)
  await Main.openUri(`${tmpDir}/file1.txt`)
  await Editor.setSelections(new Uint32Array([0, 0, 2, 4]))
  // eslint-disable-next-line e2e/prefer-typed-api -- pinned @lvce-editor/test-with-playwright does not type this fixture call
  await Command.execute('Editor.sortLinesAscending')

  await Editor.undo()
  await Editor.redo()

  await Editor.shouldHaveText('alpha\nbeta\ngamma')
}
