import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.type-open-paren-without-auto-closing'

export const test: Test = async ({ Editor, FileSystem, Main, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  const filePath = `${tmpDir}/file1.js`
  await FileSystem.writeFile(filePath, '')
  await Workspace.setUri(tmpDir)
  await Main.openUri(filePath)
  await Editor.type('(')
  await Editor.shouldHaveText('(')
  await Editor.shouldHaveSelections(new Uint32Array([0, 1, 0, 1]))
}
