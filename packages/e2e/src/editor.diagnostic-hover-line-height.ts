import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.diagnostic-hover-line-height'

export const test: Test = async ({ Command, Editor, expect, FileSystem, Locator, Main, Settings, Workspace }) => {
  try {
    // arrange
    // The normal line height of the font is taller than the editor row height here. A hover sized from the row height
    // then overflowed and showed a vertical scroll bar for a single line of text.
    await Settings.update({ 'editor.fontSize': 30, 'editor.hover': true, 'editor.lineHeight': 30 })
    await Command.execute('Editor.handleSettingsChanged')
    const tmpDir = await FileSystem.getTmpDir()
    const uri = `${tmpDir}/test.txt`
    await FileSystem.writeFile(uri, 'abcdefgh')
    await Workspace.setUri(tmpDir)
    await Main.openUri(uri)
    await Command.execute('Editor.setDiagnostics', [
      {
        columnIndex: 0,
        endColumnIndex: 8,
        endRowIndex: 0,
        message: 'Missing token',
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
    await expect(hover).toContainText('Missing token')
    await expect(hover).toHaveJSProperty('scrollHeight', 42)
    await expect(hover).toHaveJSProperty('clientHeight', 42)
  } finally {
    await Settings.update({ 'editor.fontSize': 15, 'editor.lineHeight': 20 })
    await Command.execute('Editor.handleSettingsChanged')
  }
}
