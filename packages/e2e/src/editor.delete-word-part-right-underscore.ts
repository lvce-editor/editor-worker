import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.delete-word-part-right-underscore'

export const test: Test = async ({ Editor, FileSystem, Main, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.writeFile(`${tmpDir}/file1.txt`, `foo_barBaz`)
  await Workspace.setUri(tmpDir)
  await Main.openUri(`${tmpDir}/file1.txt`)
  await Editor.setCursor(0, 3)

  await Editor.deleteWordPartRight()

  await Editor.shouldHaveText('fooBaz')
}
