import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.diagnostics-empty-preserves-scroll'

export const test: Test = async ({ Command, Editor, expect, Extension, FileSystem, Locator, Main, Settings, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  const uri = `${tmpDir}/empty-preserves-scroll.diagnostics-scroll`
  const content = Array.from({ length: 200 }, (_, index) => `é line ${index + 1}`).join('\n')
  await FileSystem.writeFile(uri, content)
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/editor.diagnostics-scroll-race'))
  await Workspace.setUri(tmpDir)
  await Settings.update({ 'editor.diagnostics': true })
  await Main.openUri(uri)
  await Command.execute('Editor.resize', { height: 120, width: 800, x: 0, y: 0 }, 10)
  await Command.executeExtensionCommand('diagnosticsScroll.waitForPendingRequest')

  await Editor.setDeltaY(800)
  const expectedRow = Locator('.EditorRow', { hasText: 'é line 41' })
  await expect(expectedRow).toBeVisible()

  await Command.executeExtensionCommand('diagnosticsScroll.resolveEmpty')

  await new Promise((resolve) => setTimeout(resolve, 10))

  const firstRow = Locator('.EditorRow', { hasText: 'é line 1' })
  await expect(firstRow).toBeHidden()
  await expect(expectedRow).toBeVisible()
}
