import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.paste-text-emoji-over-selection'

export const test: Test = async ({ Editor, FileSystem, Main, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  const filePath = `${tmpDir}/file1.txt`
  await FileSystem.writeFile(filePath, 'ab')
  await Workspace.setUri(tmpDir)
  await Main.openUri(filePath)
  await Editor.setSelections(new Uint32Array([0, 0, 0, 2]))
  await Editor.pasteText('😀')
  await Editor.shouldHaveText('😀')
  await Editor.shouldHaveSelections(new Uint32Array([0, 2, 0, 2]))
}
