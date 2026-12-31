import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.type-emoji-advances-cursor-by-code-units'

export const test: Test = async ({ Editor, FileSystem, Main, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  const filePath = `${tmpDir}/file1.txt`
  await FileSystem.writeFile(filePath, '')
  await Workspace.setUri(tmpDir)
  await Main.openUri(filePath)
  await Editor.type('😀')
  await Editor.shouldHaveText('😀')
  await Editor.shouldHaveSelections(new Uint32Array([0, 2, 0, 2]))
}
