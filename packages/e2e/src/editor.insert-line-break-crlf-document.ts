import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.insert-line-break-crlf-document'

export const test: Test = async ({ Editor, FileSystem, Main, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  const filePath = `${tmpDir}/file1.txt`
  await FileSystem.writeFile(filePath, 'a\r\nb')
  await Workspace.setUri(tmpDir)
  await Main.openUri(filePath)
  await Editor.setCursor(0, 1)
  await Editor.insertLineBreak()
  await Editor.shouldHaveText('a\n\nb')
  await Editor.shouldHaveSelections(new Uint32Array([1, 0, 1, 0]))
}
