import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'sample.diagnostic-provider-pending'

const expectUnblocked = async (operation: Promise<void>, name: string): Promise<void> => {
  const waitForOperation = async (): Promise<true> => {
    await operation
    return true
  }
  const completed = await Promise.race([waitForOperation(), new Promise<false>((resolve) => setTimeout(resolve, 1000, false))])
  if (!completed) {
    throw new Error(`${name} was blocked by pending extension diagnostics`)
  }
}

export const test: Test = async ({ Command, Editor, expect, Extension, FileSystem, Locator, Main, Settings, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  const uri = `${tmpDir}/test.pending-diagnostics`
  await FileSystem.writeFile(
    uri,
    `visible before diagnostics
second line`,
  )
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.diagnostic-provider-fast'))
  await using _extension2 = await Extension.addWebExtension(import.meta.resolve(`../fixtures/${name}`))
  await Workspace.setUri(tmpDir)
  await Settings.update({ 'editor.diagnostics': true })

  await Main.openUri(uri)

  const editorRow = Locator('.EditorRow', { hasText: 'visible before diagnostics' })
  await expect(editorRow).toBeVisible()

  const diagnostic = Locator('.Diagnostic').nth(0)
  await expect(diagnostic).toBeVisible()
  await Editor.shouldHaveDiagnostics([
    {
      columnIndex: 0,
      endColumnIndex: 4,
      endRowIndex: 0,
      message: 'Fast diagnostic for ' + uri,
      rowIndex: 0,
      type: 'warning',
    },
  ])

  await expectUnblocked(Editor.cursorDown(), 'Cursor movement')
  await Editor.shouldHaveSelections(new Uint32Array([1, 0, 1, 0]))

  await expectUnblocked(Editor.type('x'), 'Editing')
  await Editor.shouldHaveText('visible before diagnostics\nxsecond line')

  await Command.executeExtensionCommand('pendingDiagnostics.resolve')

  const expectedDiagnostics = [
    {
      columnIndex: 0,
      endColumnIndex: 4,
      endRowIndex: 0,
      message: `Fast diagnostic for ${uri}`,
      rowIndex: 0,
      type: 'warning',
    },
    {
      columnIndex: 0,
      endColumnIndex: 7,
      endRowIndex: 0,
      message: 'Resolved diagnostic',
      rowIndex: 0,
      type: 'error',
    },
  ] as const
  const diagnosticMarkers = Locator('.Editor .Diagnostic')
  await expect(diagnosticMarkers).toHaveCount(2)
  await Editor.shouldHaveDiagnostics(expectedDiagnostics)
  await expect(diagnostic).toBeVisible()
}
