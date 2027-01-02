import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.diagnostics-retained-while-pending'

export const test: Test = async ({ Command, Editor, expect, Extension, FileSystem, Locator, Main, Settings, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  const uri = `${tmpDir}/retained-diagnostics.retained-diagnostics`
  await FileSystem.writeFile(uri, 'visible before diagnostics\nsecond line')
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/editor.diagnostics-retained-slow'))
  await Workspace.setUri(tmpDir)
  await Settings.update({ 'editor.diagnostics': true })
  await Main.openUri(uri)

  const errorDecoration = Locator('.LayerDiagnostics .DiagnosticError')
  const warningDecoration = Locator('.LayerDiagnostics .DiagnosticWarning')

  await Command.executeExtensionCommand('retainedDiagnostics.waitForPendingRequest')
  await Editor.shouldHaveDiagnostics([])
  await Command.executeExtensionCommand('retainedDiagnostics.resolveSlow')
  await expect(errorDecoration).toHaveCount(1)
  await Editor.shouldHaveDiagnostics([{ columnIndex: 0, endColumnIndex: 6, endRowIndex: 1, message: 'Slow 1', rowIndex: 1, type: 'error' }])

  await Editor.setCursor(1, 0)
  await Editor.type('x')
  await Editor.shouldHaveText('visible before diagnostics\nxsecond line')
  await Command.executeExtensionCommand('retainedDiagnostics.waitForPendingRequest')
  await Editor.shouldHaveDiagnostics([{ columnIndex: 1, endColumnIndex: 7, endRowIndex: 1, message: 'Slow 1', rowIndex: 1, type: 'error' }])

  await Command.executeExtensionCommand('retainedDiagnostics.resolveSlow')
  await expect(warningDecoration).toHaveCount(1)
  await Editor.shouldHaveDiagnostics([{ columnIndex: 1, endColumnIndex: 7, endRowIndex: 1, message: 'Slow 2', rowIndex: 1, type: 'warning' }])

  await Editor.setCursor(1, 0)
  await Editor.insertLineBreak()
  await Command.executeExtensionCommand('retainedDiagnostics.waitForPendingRequest')
  await Editor.shouldHaveDiagnostics([{ columnIndex: 1, endColumnIndex: 7, endRowIndex: 2, message: 'Slow 2', rowIndex: 2, type: 'warning' }])
  await Command.executeExtensionCommand('retainedDiagnostics.resolveSlow')
  await expect(errorDecoration).toHaveCount(1)
  await Editor.shouldHaveDiagnostics([{ columnIndex: 1, endColumnIndex: 7, endRowIndex: 2, message: 'Slow 3', rowIndex: 2, type: 'error' }])
}
