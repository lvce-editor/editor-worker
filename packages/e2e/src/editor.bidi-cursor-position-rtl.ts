import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.bidi-cursor-position-rtl'

export const test: Test = async ({ Editor, expect, FileSystem, Locator, Main, Settings, Workspace }) => {
  await Settings.update({ 'editor.rtl': true })
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.writeFile(`${tmpDir}/file1.txt`, 'אבג')
  await Workspace.setUri(tmpDir)
  await Main.openUri(`${tmpDir}/file1.txt`)

  await Editor.setCursor(0, 0)

  const run = Locator('.EditorBidiRun').nth(0)
  await expect(run).toHaveCSS('direction', 'rtl')
}
