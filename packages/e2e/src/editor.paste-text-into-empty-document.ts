import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.paste-text-into-empty-document'

export const test: Test = async ({ Editor, FileSystem, Main, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  const filePath = `${tmpDir}/file1.txt`
  await FileSystem.writeFile(filePath, '')
  await Workspace.setUri(tmpDir)
  await Main.openUri(filePath)
  await Editor.pasteText('abc')
  await Editor.shouldHaveText('abc')
  await Editor.shouldHaveSelections(new Uint32Array([0, 3, 0, 3]))
}
