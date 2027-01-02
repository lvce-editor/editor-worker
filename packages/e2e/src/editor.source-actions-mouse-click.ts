import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.source-actions-mouse-click'

// Uses Locator.click, which sends real mouse input. A synthetic click would not move focus, so it would not show the blur bug.
export const test: Test = async ({ Editor, expect, Extension, FileSystem, Locator, Main }) => {
  // arrange
  const url = import.meta.resolve('../fixtures/editor.source-actions-execute')
  await using _extension = await Extension.addWebExtension(url)
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.writeFile(`${tmpDir}/src/test.xyz`, `import { add, subtract } from './add.xyz'`)
  await Main.openUri(`${tmpDir}/src/test.xyz`)
  await Editor.setCursor(0, 0)
  await Editor.openSourceActions()
  const sourceActions = Locator('.EditorSourceActions')
  await expect(sourceActions).toBeVisible()

  // act
  // eslint-disable-next-line e2e/no-direct-click -- This test verifies that a real mouse click on the rendered quick fix runs it.
  await Locator('.EditorSourceActions .SourceActionItem', { hasText: 'Organize Imports' }).click()

  // assert
  await expect(sourceActions).toBeHidden()
  const token = Locator('.Token.Unknown')
  await expect(token).toHaveText(`import { add } from './add.xyz'`)
}
