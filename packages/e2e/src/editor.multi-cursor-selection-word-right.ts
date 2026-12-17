import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.multi-cursor-selection-word-right'

export const test: Test = async ({ Command, Editor, FileSystem, Main, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.writeFile(`${tmpDir}/file1.txt`, `one two\nfoo bar`)
  await Workspace.setUri(tmpDir)
  await Main.openUri(`${tmpDir}/file1.txt`)
  await Editor.setSelections(new Uint32Array([0, 0, 0, 0, 1, 0, 1, 0]))

  // eslint-disable-next-line e2e/prefer-typed-api -- pinned @lvce-editor/test-with-playwright does not type this fixture call
  await Command.execute('Editor.selectWordRight')

  await Editor.shouldHaveSelections(new Uint32Array([0, 0, 0, 3, 1, 0, 1, 3]))
}
