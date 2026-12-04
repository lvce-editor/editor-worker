import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.select-line'

// Requires the full editor fixture to open a document and dispatch its editor actions.
export const skip = 1

export const test: Test = async ({ Editor, FileSystem, Main, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.writeFile(`${tmpDir}/file1.txt`, `abc\ndef`)
  await Workspace.setUri(tmpDir)
  await Main.openUri(`${tmpDir}/file1.txt`)
  await Editor.setCursor(1, 1)

  await Editor.selectLine()

  await Editor.shouldHaveSelections(new Uint32Array([1, 0, 1, 3]))
}
