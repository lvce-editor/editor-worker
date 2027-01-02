import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.diagnostics-source-control-ignored'

export const test: Test = async ({ Command, Editor, expect, Extension, FileSystem, Locator, Main, Settings, Workspace }) => {
  // arrange
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.writeFile(`${tmpDir}/src/main.scignored`, 'abcdefgh')
  await FileSystem.writeFile(`${tmpDir}/build/main.scignored`, 'abcdefgh')
  await using _extension = await Extension.addWebExtension(import.meta.resolve(`../fixtures/${name}`))
  await Workspace.setUri(tmpDir)
  await Settings.update({ 'editor.diagnostics': true })
  const diagnostics = Locator('.Diagnostic')
  await Main.openUri(`${tmpDir}/src/main.scignored`)
  await Command.execute('Editor.waitForDiagnostics')
  await expect(diagnostics).toHaveCount(1)

  // act
  await Main.openUri(`${tmpDir}/build/main.scignored`)
  await Command.execute('Editor.waitForDiagnostics')

  // assert
  await expect(diagnostics).toHaveCount(0)
  await Editor.shouldHaveDiagnostics([])
}
