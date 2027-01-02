import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.linked-editing'

export const test: Test = async ({ Command, Editor, expect, Extension, FileSystem, Locator, Main }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/editor.linked-editing'))
  const tmpDir = await FileSystem.getTmpDir()
  const uri = `${tmpDir}/test.linked-editing-test`
  await FileSystem.writeFile(uri, '<div></div>')
  await Main.openUri(uri)
  const linkedRanges = Locator('.LinkedEditingRange')

  // act
  await Editor.setSelections(new Uint32Array([0, 1, 0, 4]))

  // assert
  await expect(linkedRanges).toHaveCount(2)

  // act
  await Editor.type('span')

  // assert
  await Editor.shouldHaveText('<span></span>')
  await Editor.shouldHaveSelections(new Uint32Array([0, 5, 0, 5]))
  await expect(linkedRanges).toHaveCount(2)

  // act
  await Command.execute('Editor.undo')

  // assert
  await Editor.shouldHaveText('<div></div>')
  await Editor.shouldHaveSelections(new Uint32Array([0, 1, 0, 4]))

  // act
  await Editor.setCursor(0, 10)
  await expect(linkedRanges).toHaveCount(2)
  await Command.execute('Editor.handleBeforeInput', 'insertText', 'x')
  await Command.execute('Editor.handleBeforeInput', 'insertText', 'y')

  // assert
  await Editor.shouldHaveText('<divxy></divxy>')
  await Editor.shouldHaveSelections(new Uint32Array([0, 14, 0, 14]))

  // act
  await Editor.deleteCharacterLeft()

  // assert
  await Editor.shouldHaveText('<divx></divx>')

  // act
  await Command.execute('Editor.undo')
  await Command.execute('Editor.undo')

  // assert
  await Editor.shouldHaveText('<div></div>')

  // act
  await Editor.setCursor(0, 4)
  await expect(linkedRanges).toHaveCount(2)
  await Editor.type(' ')
  await Editor.type('x')

  // assert
  await Editor.shouldHaveText('<div x></div>')
  await expect(linkedRanges).toHaveCount(0)
}
