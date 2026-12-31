import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.select-down-empty-document'

export const test: Test = async ({ Command, Editor, FileSystem, Main, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  const filePath = `${tmpDir}/file1.txt`
  await FileSystem.writeFile(filePath, '')
  await Workspace.setUri(tmpDir)
  await Main.openUri(filePath)
  // eslint-disable-next-line e2e/prefer-typed-api -- pinned @lvce-editor/test-with-playwright maps Editor.selectDown to Explorer
  await Command.execute('Editor.selectDown')
  await Editor.shouldHaveSelections(new Uint32Array([0, 0, 0, 0]))
}
