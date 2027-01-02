import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.fold-provider-fallback'

export const test: Test = async ({ Command, Editor, expect, Extension, FileSystem, Locator, Main }) => {
  // arrange
  const url = import.meta.resolve('../fixtures/editor.fold-provider')
  await using _extension = await Extension.addWebExtension(url)
  const tmpDir = await FileSystem.getTmpDir()
  const content = ['# Title', 'function run() {', '  first()', '  second()', '}', 'after()'].join('\n')
  await FileSystem.writeFile(`${tmpDir}/empty.foldtest`, content)
  await FileSystem.writeFile(`${tmpDir}/error.foldtest`, content)
  const rows = Locator('.EditorRow')
  const hiddenRow = Locator('.EditorRow', { hasText: 'first()' })
  const afterRow = Locator('.EditorRow', { hasText: 'after()' })

  for (const fileName of ['empty.foldtest', 'error.foldtest']) {
    await Main.openUri(`${tmpDir}/${fileName}`)
    await expect(rows).toHaveCount(6)
    await Editor.setCursor(2, 0)

    // act
    await Command.execute('Editor.fold')

    // assert
    await expect(rows).toHaveCount(3)
    await expect(hiddenRow).toBeHidden()
    await expect(afterRow).toBeVisible()

    // act
    await Command.execute('Editor.unfoldAll')

    // assert
    await expect(rows).toHaveCount(6)
  }
}
