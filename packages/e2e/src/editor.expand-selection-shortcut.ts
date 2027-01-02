import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.expand-selection-shortcut'

export const test: Test = async ({ Editor, expect, Extension, FileSystem, KeyBoard, Locator, Main, Workspace }) => {
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/editor.expand-selection-shortcut'))
  const tmpDir = await FileSystem.getTmpDir()
  const uri = `${tmpDir}/test.ts`
  await FileSystem.writeFile(uri, 'invoke(value)')
  await Workspace.setUri(tmpDir)
  await Main.openUri(uri)
  await Editor.setCursor(0, 9)

  const editorInput = Locator('.EditorInput textarea')
  const position = Locator('.StatusBarItem[name="EditorPosition"]')
  const hover = Locator('.EditorHover')
  await expect(editorInput).toBeFocused()

  await KeyBoard.press('Control+Shift+Space')

  await expect(position).toHaveText('Ln 1, Col 13 (5 selected)')
  await Editor.shouldHaveSelections(new Uint32Array([0, 7, 0, 12]))
  await expect(hover).toBeHidden()
}
