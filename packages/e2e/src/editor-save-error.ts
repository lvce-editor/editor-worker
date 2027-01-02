import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor-save-error'

// Requires the integrated editor and extension host to load the provider fixture.
export const skip = 1

export const test: Test = async ({ Editor, expect, Extension, Locator, Main, Workspace }) => {
  // arrange
  const extensionUri = import.meta.resolve('../fixtures/write-file-error')
  await using _extension = await Extension.addWebExtension(extensionUri)
  const prefix = 'extension-host://xyz://'
  await Workspace.setUri(prefix)
  const errorFile = `${prefix}/test.txt`
  await Main.openUri(errorFile)
  const tab = Locator('.MainTab[title$="test.txt"]')
  await expect(tab).toBeVisible()
  await Editor.shouldHaveText('Hello World')

  // act
  await Main.save()

  // assert
  await Editor.shouldHaveText('Hello World')
  // TODO should probably show a notification or modal with the error message
}
