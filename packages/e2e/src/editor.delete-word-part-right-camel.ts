import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.delete-word-part-right-camel'

export const test: Test = async ({ Editor, FileSystem, Main, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.writeFile(`${tmpDir}/file1.txt`, `myHTTPServer`)
  await Workspace.setUri(tmpDir)
  await Main.openUri(`${tmpDir}/file1.txt`)
  await Editor.setCursor(0, 2)

  await Editor.deleteWordPartRight()

  await Editor.shouldHaveText('myServer')
}
