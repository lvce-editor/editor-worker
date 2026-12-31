import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.multi-cursor-insert-line-break-empty-lines'

export const test: Test = async ({ Editor, FileSystem, Main, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  const filePath = `${tmpDir}/file1.txt`
  await FileSystem.writeFile(filePath, '\n')
  await Workspace.setUri(tmpDir)
  await Main.openUri(filePath)
  await Editor.setSelections(new Uint32Array([0, 0, 0, 0, 1, 0, 1, 0]))
  await Editor.insertLineBreak()
  await Editor.shouldHaveText('\n'.repeat(3))
}
