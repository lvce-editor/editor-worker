import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.hover-code-lens'

export const test: Test = async ({ Command, expect, Extension, FileSystem, Locator, Main, Settings, Workspace }) => {
  // arrange
  await Settings.update({ 'editor.codeLens': true, 'editor.hover': true, 'editor.hoverDelay': 10 })
  const tmpDir = await FileSystem.getTmpDir()
  const uri = `${tmpDir}/hover-code-lens.json`
  await FileSystem.writeFile(uri, '{\n  "name": "sample"\n}')
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/editor.hover-code-lens'))
  await Workspace.setUri(tmpDir)
  await Main.openUri(uri)
  const codeLens = Locator('.EditorCodeLenses')
  await expect(codeLens).toHaveCount(1)
  await expect(codeLens).toContainText('Hover Test Lens')
  await Command.execute('Editor.resize', { height: 200, width: 800, x: 0, y: 0 }, 10)
  await Command.execute('Editor.setDiagnostics', [
    {
      code: 'hover-code-lens',
      columnIndex: 0,
      endColumnIndex: 18,
      endRowIndex: 1,
      message: 'Hover for the line below the code lens',
      rowIndex: 1,
      source: 'hover-code-lens-test',
      type: 'error',
      uri,
    },
  ])
  const hover = Locator('.EditorHover')
  // With 20px rows, view row 1 (y 20-40) is the code lens and view row 2 (y 40-60) is document row 1.
  const codeLensY = 30
  const textY = 50

  // act: resting on the code lens must not show the hover of the line below it
  await Command.execute('Editor.handleMouseMove', 60, codeLensY, false)
  await new Promise((resolve) => setTimeout(resolve, 200))

  // assert
  await expect(hover).toBeHidden()

  // act: resting on the line itself still shows its hover
  await Command.execute('Editor.handleMouseMove', 60, textY, false)

  // assert
  await expect(hover).toBeVisible()
  await expect(hover).toContainText('Hover for the line below the code lens')

  // act: moving back onto the code lens dismisses the hover
  await Command.execute('Editor.handleMouseMove', 60, codeLensY, false)

  // assert
  await expect(hover).toBeHidden()
}
