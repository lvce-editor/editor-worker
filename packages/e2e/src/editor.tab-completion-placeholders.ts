import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.tab-completion-placeholders'

export const test: Test = async ({ Editor, Extension, FileSystem, KeyBoard, Main }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/editor.tab-completion-placeholders'))
  const tmpDir = await FileSystem.getTmpDir()
  const uri = `${tmpDir}/test.tab-completion-placeholders-test`
  await FileSystem.writeFile(uri, 'link')
  await Main.openUri(uri)
  await Editor.setCursor(0, 4)

  // act
  await KeyBoard.press('Tab')

  // assert
  await Editor.shouldHaveText('<a href="url">text</a>')
  await Editor.shouldHaveSelections(new Uint32Array([0, 9, 0, 12]))

  // act
  await Editor.type('/a')
  await Editor.deleteCharacterLeft()
  await Editor.handleTab()

  // assert
  await Editor.shouldHaveText('<a href="/">text</a>')
  await Editor.shouldHaveSelections(new Uint32Array([0, 12, 0, 16]))

  // act
  await Editor.handleTab()

  // assert
  await Editor.shouldHaveText('<a href="/">text</a>')
  await Editor.shouldHaveSelections(new Uint32Array([0, 20, 0, 20]))

  // act
  await Editor.handleTab()

  // assert
  await Editor.shouldHaveText('<a href="/">text</a>  ')
}
