import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'find-widget-ctrl-a-after-editor-click'

// Needs @lvce-editor/find-widget-worker with the focus-context re-publish fix (find-widget-worker PR #497).
// Enable this once the fixed release is consumed by the build used by this suite.
export const skip = 1

export const test: Test = async ({ Editor, expect, FileSystem, FindWidget, KeyBoard, Locator, Main, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.writeFile(`${tmpDir}/file1.txt`, 'target target target\ntarget target target')
  await Workspace.setUri(tmpDir)
  await Main.openUri(`${tmpDir}/file1.txt`)
  await Editor.setCursor(0, 0)
  await Editor.openFind()
  await FindWidget.setValue('target')

  const findWidgetInput = Locator('.FindWidget .MultilineInputBox')
  const editorInput = Locator('[name="editor"]')
  const editorRows = Locator('.EditorRow')
  await expect(findWidgetInput).toBeFocused()
  await expect(editorRows).toHaveCount(2)

  // act - move focus from the find input to the editor by clicking a row
  // eslint-disable-next-line e2e/no-direct-click
  await editorRows.nth(1).click()
  await expect(editorInput).toBeFocused()

  // act - click back into the find input, then select all with the keyboard
  // eslint-disable-next-line e2e/no-direct-click
  await findWidgetInput.click()
  await expect(findWidgetInput).toBeFocused()
  await KeyBoard.press('Control+a')

  // assert - ctrl+a must not select all editor text; the editor selection stays at the caret
  await Editor.shouldHaveSelections(new Uint32Array([0, 0, 0, 0]))
  await expect(findWidgetInput).toBeFocused()
}
