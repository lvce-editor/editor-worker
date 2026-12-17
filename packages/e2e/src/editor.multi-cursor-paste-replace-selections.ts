import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.multi-cursor-paste-replace-selections'

export const test: Test = async ({ Command, Editor, FileSystem, Main, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.writeFile(`${tmpDir}/file1.txt`, 'alpha beta\ngamma beta')
  await Workspace.setUri(tmpDir)
  await Main.openUri(`${tmpDir}/file1.txt`)
  await Editor.setSelections(new Uint32Array([0, 6, 0, 10, 1, 6, 1, 10]))

  // eslint-disable-next-line e2e/prefer-typed-api -- pinned @lvce-editor/test-with-playwright does not type this fixture call
  await Command.execute('Editor.pasteText', 'X')

  await Editor.shouldHaveText('alpha X\ngamma X')
  await Editor.shouldHaveSelections(new Uint32Array([0, 7, 0, 7, 1, 7, 1, 7]))
}
