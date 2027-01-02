import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.hover-markdown-syntax'

export const test: Test = async ({ Command, Editor, expect, Extension, FileSystem, Locator, Main, Settings }) => {
  // arrange
  await Settings.update({ 'editor.hover': true })
  const url = import.meta.resolve('../fixtures/editor.hover-markdown-syntax')
  await using _extension = await Extension.addWebExtension(url)
  const tmpDir = await FileSystem.getTmpDir()
  const uri = `${tmpDir}/src/test.mdsyntax`
  await FileSystem.writeFile(uri, 'globalThis.AbortSignal.abort()')
  await Main.openUri(uri)

  // act
  await Editor.setCursor(0, 11)
  await Command.execute('Editor.showHover', { columnIndex: 11, rowIndex: 0 })

  // assert
  const hover = Locator('.EditorHover')
  const codeBlocks = hover.locator('.HoverDocumentation pre code')
  const typeScriptBlock = codeBlocks.nth(0)
  const keyword = typeScriptBlock.locator('.Token.Keyword')
  const numeric = typeScriptBlock.locator('.Token.Numeric')
  const plainBlock = codeBlocks.nth(1)
  const plainTokens = plainBlock.locator('.Token')
  await expect(hover).toBeVisible()
  await expect(codeBlocks).toHaveCount(2)
  // a ts fence is highlighted with the token classes of the typescript language, not the editor file language
  await expect(typeScriptBlock).toContainText('const answer = 42')
  await expect(keyword).toHaveText('const')
  await expect(numeric).toHaveText('42')
  // a fence with an unknown language stays plain text
  await expect(plainBlock).toContainText('plain text')
  await expect(plainTokens).toHaveCount(0)
}
