import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.diagnostic-trailing-whitespace-squiggle'

export const test: Test = async ({ Command, expect, FileSystem, Locator, Main, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  const uri = `${tmpDir}/trailing-whitespace.txt`
  await FileSystem.writeFile(uri, 'Some text \nport = ')
  await Workspace.setUri(tmpDir)
  await Main.openUri(uri)

  await Command.execute('Editor.setDiagnostics', [
    {
      code: 'MD009',
      columnIndex: 9,
      endColumnIndex: 10,
      endRowIndex: 0,
      message: 'trailing space',
      rowIndex: 0,
      source: 'test',
      type: 'warning',
      uri,
    },
    {
      code: 'toml',
      columnIndex: 7,
      endColumnIndex: 7,
      endRowIndex: 1,
      message: 'missing value',
      rowIndex: 1,
      source: 'test',
      type: 'error',
      uri,
    },
  ])

  // The squiggle must sit after the last visible character, with a positive width. Existence alone is not enough.
  const diagnostics = Locator('.Diagnostic')
  await expect(diagnostics).toHaveCount(2)
  const trailingSpaceDiagnostic = diagnostics.nth(0)
  await expect(trailingSpaceDiagnostic).toHaveCSS('left', '85.5px')
  await expect(trailingSpaceDiagnostic).toHaveCSS('width', '9.5px')
  await expect(trailingSpaceDiagnostic).toHaveCSS('top', '0px')
  const endOfLineDiagnostic = diagnostics.nth(1)
  await expect(endOfLineDiagnostic).toHaveCSS('left', '66.5px')
  await expect(endOfLineDiagnostic).toHaveCSS('width', '9.5px')
  await expect(endOfLineDiagnostic).toHaveCSS('top', '20px')
}
