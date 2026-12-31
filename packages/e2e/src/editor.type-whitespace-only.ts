import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.type-whitespace-only'

export const test: Test = async ({ Editor, FileSystem, Main, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  const filePath = `${tmpDir}/file1.txt`
  await FileSystem.writeFile(filePath, '')
  await Workspace.setUri(tmpDir)
  await Main.openUri(filePath)
  await Editor.setCursor(0, 0)
  await Editor.type(' '.repeat(3))
  await Editor.shouldHaveText(' '.repeat(3))
  await Editor.shouldHaveSelections(new Uint32Array([0, 3, 0, 3]))
}
