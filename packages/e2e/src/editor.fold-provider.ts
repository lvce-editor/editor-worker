import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.fold-provider'

export const test: Test = async ({ Command, Editor, expect, Extension, FileSystem, Locator, Main }) => {
  // arrange
  const url = import.meta.resolve('../fixtures/editor.fold-provider')
  await using _extension = await Extension.addWebExtension(url)
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.writeFile(`${tmpDir}/test.foldtest`, ['# Title', 'intro', '## Section', 'body', 'more', '# Other', 'tail'].join('\n'))
  await Main.openUri(`${tmpDir}/test.foldtest`)
  const rows = Locator('.EditorRow')
  const bodyRow = Locator('.EditorRow', { hasText: 'body' })
  const sectionRow = Locator('.EditorRow', { hasText: '## Section' })
  const otherRow = Locator('.EditorRow', { hasText: '# Other' })
  const firstRow = rows.nth(0)
  const secondRow = rows.nth(1)
  await expect(rows).toHaveCount(7)
  await Editor.setCursor(3, 0)

  // act
  await Command.execute('Editor.fold')

  // assert
  await expect(rows).toHaveCount(5)
  await expect(bodyRow).toBeHidden()
  await expect(sectionRow).toBeVisible()
  await expect(otherRow).toBeVisible()

  // act
  await Command.execute('Editor.unfold')

  // assert
  await expect(rows).toHaveCount(7)

  // act
  await Command.execute('Editor.foldAll')

  // assert
  await expect(rows).toHaveCount(2)
  await expect(firstRow).toHaveText('# Title')
  await expect(secondRow).toHaveText('# Other')

  // act
  await Command.execute('Editor.unfoldAll')

  // assert
  await expect(rows).toHaveCount(7)
}
