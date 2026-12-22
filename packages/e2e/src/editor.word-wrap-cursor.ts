import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.word-wrap-cursor'

export const test: Test = async ({ Command, Editor, expect, FileSystem, Locator, Main, Settings, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  const uri = `${tmpDir}/file.txt`
  // Only one of the words fits into a row
  const line = ['a', 'b', 'c'].map((letter) => letter.repeat(40)).join(' ')
  await FileSystem.writeFile(uri, `first\n${line}\nlast`)
  await Settings.update({ 'editor.wordWrap': 'on' })
  await Workspace.setUri(tmpDir)
  await Main.openUri(uri)
  await Command.execute('Editor.resize', { height: 400, width: 600, x: 0, y: 0 })
  const rows = Locator('.EditorRow')
  await expect(rows).toHaveCount(5)

  // cursor movement
  await Editor.setCursor(0, 3)
  await Editor.cursorDown()
  await Editor.shouldHaveSelections(new Uint32Array([1, 3, 1, 3]))
  await Editor.cursorDown()
  await Editor.shouldHaveSelections(new Uint32Array([1, 44, 1, 44]))
  await Editor.cursorEnd()
  await Editor.shouldHaveSelections(new Uint32Array([1, 81, 1, 81]))
  await Editor.cursorHome()
  await Editor.shouldHaveSelections(new Uint32Array([1, 41, 1, 41]))
  await Editor.cursorDown()
  await Editor.shouldHaveSelections(new Uint32Array([1, 82, 1, 82]))
  await Editor.cursorDown()
  await Editor.shouldHaveSelections(new Uint32Array([2, 0, 2, 0]))
  await Editor.cursorUp()
  await Editor.shouldHaveSelections(new Uint32Array([1, 82, 1, 82]))

  // clicking on continuation rows
  await Command.execute('Editor.handleSingleClick', 0, 0, 50)
  await Editor.shouldHaveSelections(new Uint32Array([1, 41, 1, 41]))
  await Command.execute('Editor.handleSingleClick', 0, 590, 50)
  await Editor.shouldHaveSelections(new Uint32Array([1, 81, 1, 81]))
  await Command.execute('Editor.handleSingleClick', 0, 0, 90)
  await Editor.shouldHaveSelections(new Uint32Array([2, 0, 2, 0]))

  // typing on a continuation row
  await Editor.setCursor(1, 82)
  await Editor.type('x')
  await Editor.shouldHaveSelections(new Uint32Array([1, 83, 1, 83]))
  const fourthRow = rows.nth(3)
  await expect(fourthRow).toHaveText(`x${'c'.repeat(40)}`)

  // a selection is rendered on each visual row
  const selections = Locator('.EditorSelection')
  await Editor.setSelections(new Uint32Array([1, 5, 1, 90]))
  await expect(selections).toHaveCount(3)

  await Settings.update({ 'editor.wordWrap': 'off' })
}
