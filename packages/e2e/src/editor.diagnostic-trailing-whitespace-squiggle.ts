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
      code: 9,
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
      code: 7,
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

  // Horizontal geometry depends on the measured character width, which differs between platforms
  // (macOS and Windows measure about 9.7px per character, Linux 9.5px), so exact left/width values are
  // asserted in unit tests. Here the squiggles must render on their rows.
  const diagnostics = Locator('.Diagnostic')
  await expect(diagnostics).toHaveCount(2)
  const trailingSpaceDiagnostic = diagnostics.nth(0)
  await expect(trailingSpaceDiagnostic).toBeVisible()
  await expect(trailingSpaceDiagnostic).toHaveCSS('top', '0px')
  const endOfLineDiagnostic = diagnostics.nth(1)
  await expect(endOfLineDiagnostic).toBeVisible()
  await expect(endOfLineDiagnostic).toHaveCSS('top', '20px')
}
