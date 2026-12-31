import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.paste-text-over-multiline-selection'

export const test: Test = async ({ Editor, FileSystem, Main, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  const filePath = `${tmpDir}/file1.txt`
  await FileSystem.writeFile(filePath, 'a\nb\nc')
  await Workspace.setUri(tmpDir)
  await Main.openUri(filePath)
  await Editor.setSelections(new Uint32Array([0, 1, 2, 0]))
  await Editor.pasteText('X')
  await Editor.shouldHaveText('aXc')
  await Editor.shouldHaveSelections(new Uint32Array([0, 2, 0, 2]))
}
