import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.diagnostics-already-scrolled-preserves-latest-scroll'

export const test: Test = async ({ Command, Editor, expect, Extension, FileSystem, Locator, Main, Settings, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  const uri = `${tmpDir}/already-scrolled-preserves-latest-scroll.diagnostics-scroll`
  const content = Array.from({ length: 200 }, (_, index) => `é line ${index + 1}`).join('\n')
  await FileSystem.writeFile(uri, content)
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/editor.diagnostics-scroll-race'))
  await Workspace.setUri(tmpDir)
  await Settings.update({ 'editor.diagnostics': true })
  await Main.openUri(uri)
  await Command.execute('Editor.resize', { height: 120, width: 800, x: 0, y: 0 }, 10)
  await Command.executeExtensionCommand('diagnosticsScroll.waitForPendingRequest')

  await Editor.setDeltaY(400)
  const initialExpectedRow = Locator('.EditorRow', { hasText: 'é line 21' })
  await expect(initialExpectedRow).toBeVisible()

  await Command.executeExtensionCommand('diagnosticsScroll.resolveMany', 1, 120)
  await new Promise((resolve) => setTimeout(resolve, 2))
  await Editor.setDeltaY(1200)

  const diagnosticMarkers = Locator('.Editor .ScrollBarDiagnostic')
  await expect(diagnosticMarkers).toHaveCount(120)
  const firstRow = Locator('.EditorRow', { hasText: 'é line 1' })
  const expectedRow = Locator('.EditorRow', { hasText: 'é line 81' })
  await expect(firstRow).toBeHidden()
  await expect(expectedRow).toBeVisible()
}
