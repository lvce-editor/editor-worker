import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.gutter-left-inset-live-toggle'

export const test: Test = async ({ Command, expect, FileSystem, Locator, Main, Settings, Workspace }) => {
  // arrange
  await Settings.update({ 'editor.lineNumbers': false })
  const tmpDir = await FileSystem.getTmpDir()
  const filePath = `${tmpDir}/gutter-left-inset-live-toggle.txt`
  await FileSystem.writeFile(filePath, 'line 1\nline 2')
  await Workspace.setUri(tmpDir)
  await Main.openUri(filePath)
  await Command.execute('Editor.handleSettingsChanged')

  const editorContent = Locator('.EditorContent')
  const gutter = Locator('.Gutter')

  // assert: hidden gutter insets the text
  await expect(gutter).toHaveCount(0)
  await expect(editorContent).toHaveCSS('margin-left', '6px')

  // act: showing line numbers replaces the inset with the gutter, no doubled offset
  await Settings.update({ 'editor.lineNumbers': true })
  await Command.execute('Editor.handleSettingsChanged')

  // assert
  await expect(gutter).toBeVisible()
  await expect(editorContent).toHaveCSS('margin-left', '0px')

  // act: hiding them again restores the inset
  await Settings.update({ 'editor.lineNumbers': false })
  await Command.execute('Editor.handleSettingsChanged')

  // assert
  await expect(gutter).toHaveCount(0)
  await expect(editorContent).toHaveCSS('margin-left', '6px')
}
