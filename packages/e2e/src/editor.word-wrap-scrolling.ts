import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.word-wrap-scrolling'

export const test: Test = async ({ Command, Editor, expect, FileSystem, Locator, Main, Settings, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  const uri = `${tmpDir}/file.txt`
  const words = Array.from({ length: 100 }, (_, index) => String(index).padStart(40, 'a'))
  await FileSystem.writeFile(uri, words.join(' '))
  await Settings.update({ 'editor.wordWrap': 'on' })
  await Workspace.setUri(tmpDir)
  await Main.openUri(uri)
  await Command.execute('Editor.resize', { height: 400, width: 600, x: 0, y: 0 })
  const rows = Locator('.EditorRow')
  const firstRow = rows.nth(0)
  await expect(firstRow).toHaveText(`${words[0]} `)

  await Editor.setDeltaY(100_000)

  const lastRow = Locator('.EditorRow', { hasText: words[99] })
  await expect(lastRow).toBeVisible()

  // moving the cursor reveals its visual row
  await Editor.setCursor(0, 0)
  await Editor.cursorDown()
  await Editor.shouldHaveSelections(new Uint32Array([0, 41, 0, 41]))
  const secondRow = rows.nth(1)
  await expect(secondRow).toHaveText(`${words[1]} `)

  await Settings.update({ 'editor.wordWrap': 'off' })
}
