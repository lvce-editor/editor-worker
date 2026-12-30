import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.diagnostic-hover-code-without-source'

export const test: Test = async ({ Command, Editor, expect, FileSystem, Locator, Main, Settings, Workspace }) => {
  // arrange
  await Settings.update({ 'editor.hover': true })
  const tmpDir = await FileSystem.getTmpDir()
  const uri = `${tmpDir}/test.txt`
  await FileSystem.writeFile(uri, 'abcdefgh')
  await Workspace.setUri(tmpDir)
  await Main.openUri(uri)
  await Command.execute('Editor.setDiagnostics', [
    {
      code: 521,
      columnIndex: 0,
      endColumnIndex: 8,
      endRowIndex: 0,
      message: 'Comments are not permitted in JSON.',
      rowIndex: 0,
      type: 'error',
      uri,
    },
  ])
  const diagnostic = Locator('.Diagnostic')
  await expect(diagnostic).toBeVisible()

  // act
  await Editor.setCursor(0, 2)
  await Command.execute('Editor.showHover')

  // assert
  const hover = Locator('.EditorHover')
  await expect(hover).toBeVisible()
  await expect(hover).toContainText('Comments are not permitted in JSON.')
  await expect(hover).toContainText('(521)')
}
