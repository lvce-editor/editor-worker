import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.type-with-auto-closing-overtype'

// Requires the full editor fixture to open a document and dispatch its editor actions.
export const skip = 1

export const test: Test = async ({ Command, Editor, FileSystem, Main, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.writeFile(`${tmpDir}/file1.txt`, '')
  await Workspace.setUri(tmpDir)
  await Main.openUri(`${tmpDir}/file1.txt`)
  await Editor.setCursor(0, 0)
  // eslint-disable-next-line e2e/prefer-typed-api -- pinned @lvce-editor/test-with-playwright does not type this fixture call
  await Command.execute('Editor.typeWithAutoClosing', '(')

  // eslint-disable-next-line e2e/prefer-typed-api -- pinned @lvce-editor/test-with-playwright does not type this fixture call
  await Command.execute('Editor.typeWithAutoClosing', ')')

  await Editor.shouldHaveText('()')
  await Editor.shouldHaveSelections(new Uint32Array([0, 2, 0, 2]))
}
