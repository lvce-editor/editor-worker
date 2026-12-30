import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.gutter-disabled-left-inset'

export const test: Test = async ({ Command, Editor, expect, FileSystem, Locator, Main, Settings, Workspace }) => {
  // arrange
  await Settings.update({ 'editor.lineNumbers': false })
  const tmpDir = await FileSystem.getTmpDir()
  const filePath = `${tmpDir}/gutter-disabled-left-inset.txt`
  await FileSystem.writeFile(filePath, 'alpha bravo charlie')
  await Workspace.setUri(tmpDir)
  await Main.openUri(filePath)
  await Command.execute('Editor.resize', { height: 600, width: 800, x: 0, y: 0 }, 10)

  // assert: the text is inset so the column 1 cursor does not cover the first glyph
  const editorContent = Locator('.EditorContent')
  await expect(editorContent).toHaveCSS('margin-left', '6px')

  // act: a pointer inside the inset maps to column 0, using the same offset as the worker's layout
  await Command.execute('Editor.handlePointerDown', 0, false, false, 3, 1, 1, 6)
  await Command.execute('Editor.handleMouseDown', 0, false, false, 3, 1, 1)

  // assert
  await Editor.shouldHaveSelections(new Uint32Array([0, 0, 0, 0]))
}
