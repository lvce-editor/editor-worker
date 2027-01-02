import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.hover-markdown-height'

export const test: Test = async ({ Command, Editor, expect, Extension, FileSystem, Locator, Main, Settings }) => {
  // arrange
  await Settings.update({ 'editor.hover': true })
  const url = import.meta.resolve('../fixtures/editor.hover-markdown-height')
  await using _extension = await Extension.addWebExtension(url)
  const tmpDir = await FileSystem.getTmpDir()
  const uri = `${tmpDir}/src/test.mdh`
  await FileSystem.writeFile(uri, 'globalThis.AbortSignal.abort()')
  await Main.openUri(uri)

  // act
  await Editor.setCursor(0, 11)
  await Command.execute('Editor.showHover', { columnIndex: 11, rowIndex: 0 })

  // assert
  const hover = Locator('.EditorHover')
  await expect(hover).toBeVisible()
  await expect(hover).toContainText('Read MDN Reference')
  // a single line of documentation: the hover is as tall as its rendered content, not the raw markdown source
  await expect(hover).toHaveCSS('height', '37px')
}
