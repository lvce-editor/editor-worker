import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.hover-short-width'

export const test: Test = async ({ Command, Editor, expect, Extension, FileSystem, Locator, Main, Settings }) => {
  // arrange
  await Settings.update({ 'editor.hover': true })
  const url = import.meta.resolve('../fixtures/editor.hover-short-width')
  await using _extension = await Extension.addWebExtension(url)
  const tmpDir = await FileSystem.getTmpDir()
  const uri = `${tmpDir}/src/test.swh`
  await FileSystem.writeFile(uri, 'globalThis.AbortSignal.abort()')
  await Main.openUri(uri)

  // act
  await Editor.setCursor(0, 11)
  await Command.execute('Editor.showHover', { columnIndex: 11, rowIndex: 0 })

  // assert
  const hover = Locator('.EditorHover')
  await expect(hover).toBeVisible()
  await expect(hover).toContainText('any')
  // The content is three characters, so the hover uses its minimum width of 80px instead of the 600px maximum.
  // The 1px borders are outside the client width.
  await expect(hover).toHaveCSS('width', '80px')
  await expect(hover).toHaveJSProperty('clientWidth', 78)
}
