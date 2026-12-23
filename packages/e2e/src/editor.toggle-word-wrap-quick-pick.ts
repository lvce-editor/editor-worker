import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.toggle-word-wrap-quick-pick'

export const test: Test = async ({ Command, Editor, expect, FileSystem, Locator, Main, QuickPick, Settings, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  const uri = `${tmpDir}/file.txt`
  // Only one of the words fits into a row
  const words = ['a', 'b', 'c'].map((letter) => letter.repeat(40))
  await FileSystem.writeFile(uri, `first\n${words.join(' ')}\nlast`)
  await Settings.update({ 'editor.horizontalVirtualizationThreshold': 1000, 'editor.lineNumbers': true, 'editor.wordWrap': 'off' })
  await Workspace.setUri(tmpDir)
  await Main.openUri(uri)
  await Command.execute('Editor.resize', { height: 400, width: 600, x: 0, y: 0 })

  const rows = Locator('.EditorRow')
  const lineNumbers = Locator('.LineNumber')
  const secondRow = rows.nth(1)
  const thirdRow = rows.nth(2)
  const fourthRow = rows.nth(3)
  const fifthRow = rows.nth(4)
  const secondLineNumber = lineNumbers.nth(1)
  const thirdLineNumber = lineNumbers.nth(2)
  const fourthLineNumber = lineNumbers.nth(3)
  const fifthLineNumber = lineNumbers.nth(4)
  const horizontalScrollBar = Locator('.ScrollBarThumbHorizontal')
  await expect(rows).toHaveCount(3)
  await expect(horizontalScrollBar).toHaveCount(1)

  await QuickPick.open()
  await QuickPick.selectItem('View: Toggle Word Wrap')

  await expect(rows).toHaveCount(5)
  await expect(secondRow).toHaveText(`${words[0]} `)
  await expect(thirdRow).toHaveText(`${words[1]} `)
  await expect(fourthRow).toHaveText(words[2])
  await expect(fifthRow).toHaveText('last')
  await expect(lineNumbers).toHaveCount(5)
  await expect(secondLineNumber).toHaveText('2')
  await expect(thirdLineNumber).toHaveText('')
  await expect(fourthLineNumber).toHaveText('')
  await expect(fifthLineNumber).toHaveText('3')
  await expect(horizontalScrollBar).toHaveCount(0)

  // editing and resizing wrap again
  await Editor.setCursor(1, 0)
  await Editor.type(`${'d'.repeat(40)} `)
  await expect(rows).toHaveCount(6)
  await expect(secondRow).toHaveText(`${'d'.repeat(40)} `)
  await Command.execute('Editor.resize', { height: 400, width: 5000, x: 0, y: 0 })
  await expect(rows).toHaveCount(3)
  await Command.execute('Editor.resize', { height: 400, width: 600, x: 0, y: 0 })
  await expect(rows).toHaveCount(6)

  await QuickPick.open()
  await QuickPick.selectItem('View: Toggle Word Wrap')

  await expect(rows).toHaveCount(3)
  await expect(secondRow).toHaveText(['d'.repeat(40), ...words].join(' '))
  await expect(horizontalScrollBar).toHaveCount(1)
}
