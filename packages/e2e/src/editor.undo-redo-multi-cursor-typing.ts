import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.undo-redo-multi-cursor-typing'

// Requires the full editor fixture to open a document and dispatch its editor actions.
export const skip = 1

export const test: Test = async ({ Editor, FileSystem, Main, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.writeFile(`${tmpDir}/file1.txt`, 'one\ntwo\nthree')
  await Workspace.setUri(tmpDir)
  await Main.openUri(`${tmpDir}/file1.txt`)
  await Editor.setSelections(new Uint32Array([0, 3, 0, 3, 1, 3, 1, 3, 2, 5, 2, 5]))
  await Editor.type('!')

  await Editor.undo()
  await Editor.redo()

  await Editor.shouldHaveText('one!\ntwo!\nthree!')
}
