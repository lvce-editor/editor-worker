import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.scrollbar-diagnostic-short-file-row'

export const test: Test = async ({ Command, expect, FileSystem, Locator, Main, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  const uri = `${tmpDir}/short-file-row.txt`
  await FileSystem.writeFile(uri, 'first\nsecond\nthird')
  await Workspace.setUri(tmpDir)
  await Main.openUri(uri)

  await Command.execute('Editor.setDiagnostics', [
    {
      code: 1,
      columnIndex: 0,
      endColumnIndex: 0,
      endRowIndex: 2,
      message: 'error',
      rowIndex: 2,
      source: 'test',
      type: 'error',
      uri,
    },
  ])

  // The file is shorter than the editor, so the scroll bar marker sits at the height of its line (two rows, 40px).
  const diagnosticMarker = Locator('.Editor .ScrollBarDiagnostic')
  await expect(diagnosticMarker).toHaveCount(1)
  await expect(diagnosticMarker).toHaveCSS('top', '40px')
}
