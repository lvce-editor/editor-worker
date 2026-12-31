import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.select-up-first-line-noop'

export const test: Test = async ({ Command, Editor, FileSystem, Main, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  const filePath = `${tmpDir}/file1.txt`
  await FileSystem.writeFile(filePath, 'abc')
  await Workspace.setUri(tmpDir)
  await Main.openUri(filePath)
  await Editor.setCursor(0, 1)
  // eslint-disable-next-line e2e/prefer-typed-api -- pinned @lvce-editor/test-with-playwright maps Editor.selectUp to Explorer
  await Command.execute('Editor.selectUp')
  await Editor.shouldHaveSelections(new Uint32Array([0, 1, 0, 1]))
}
