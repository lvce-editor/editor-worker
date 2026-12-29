import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.hover-scroll-dismissal'

export const test: Test = async ({ Command, Editor, expect, FileSystem, Locator, Main, Settings, Workspace }) => {
  await Settings.update({ 'editor.hover': true })
  const tmpDir = await FileSystem.getTmpDir()
  const uri = `${tmpDir}/hover-scroll-dismissal.txt`
  const lines = Array.from({ length: 300 }, (_, index) => `line ${index}`)
  await FileSystem.writeFile(uri, lines.join('\n'))
  await Workspace.setUri(tmpDir)
  await Main.openUri(uri)
  await Command.execute('Editor.setDiagnostics', [
    {
      code: 'hover-scroll-dismissal',
      columnIndex: 0,
      endColumnIndex: 4,
      endRowIndex: 0,
      message: 'Hover anchored to the first line',
      rowIndex: 0,
      source: 'hover-scroll-dismissal-test',
      type: 'error',
      uri,
    },
  ])
  const hover = Locator('.EditorHover')

  // Scrolling the viewport away from the hover anchor dismisses it.
  await Editor.setCursor(0, 1)
  await Command.execute('Editor.showHover')
  await expect(hover).toBeVisible()
  await Editor.setDeltaY(200)
  await expect(hover).toBeHidden()

  // Scrolling by the same amount again still leaves no stale hover behind.
  await Editor.setDeltaY(-200)
  await expect(hover).toBeHidden()

  // A fresh hover request after scrolling is shown again.
  await Editor.setCursor(0, 1)
  await Command.execute('Editor.showHover')
  await expect(hover).toBeVisible()
}
