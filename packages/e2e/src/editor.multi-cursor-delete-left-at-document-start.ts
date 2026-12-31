import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.multi-cursor-delete-left-at-document-start'

export const test: Test = async ({ Editor, FileSystem, Main, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  const filePath = `${tmpDir}/file1.txt`
  await FileSystem.writeFile(filePath, 'ab\ncd')
  await Workspace.setUri(tmpDir)
  await Main.openUri(filePath)
  await Editor.setSelections(new Uint32Array([0, 0, 0, 0, 1, 0, 1, 0]))
  await Editor.deleteCharacterLeft()
  await Editor.shouldHaveText('abcd')
}
