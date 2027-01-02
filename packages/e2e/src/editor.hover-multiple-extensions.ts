import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.hover-multiple-extensions'

export const test: Test = async ({ Command, Editor, expect, Extension, FileSystem, Locator, Main, Settings }) => {
  // arrange
  await Settings.update({ 'editor.diagnostics': false, 'editor.hover': true })
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/editor.hover-multiple-extensions-a'))
  await using _extension2 = await Extension.addWebExtension(import.meta.resolve('../fixtures/editor.hover-multiple-extensions-b'))
  const tmpDir = await FileSystem.getTmpDir()
  const uri = `${tmpDir}/test.multiple-hover`
  await FileSystem.writeFile(uri, 'hover target')
  await Main.openUri(uri)
  await Editor.setCursor(0, 0)

  // act
  await Command.execute('Editor.showHover', { columnIndex: 0, rowIndex: 0 })

  // assert
  const documentation = Locator('.EditorHover .HoverDocumentation')
  const firstDocumentation = documentation.nth(0)
  const secondDocumentation = documentation.nth(1)
  await expect(documentation).toHaveCount(2)
  await expect(firstDocumentation).toHaveText('hover a\n')
  await expect(secondDocumentation).toHaveText('hover b\n')

  // act - the first extension fails for this position
  await Command.execute('Editor.showHover', { columnIndex: 8, rowIndex: 0 })

  // assert
  await expect(documentation).toHaveCount(1)
  await expect(documentation).toHaveText('hover b\n')
}
