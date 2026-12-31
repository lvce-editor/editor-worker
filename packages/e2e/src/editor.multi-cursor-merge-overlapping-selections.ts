import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.multi-cursor-merge-overlapping-selections'

export const test: Test = async ({ Editor, FileSystem, Main, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  const filePath = `${tmpDir}/file1.txt`
  await FileSystem.writeFile(filePath, 'abcdef')
  await Workspace.setUri(tmpDir)
  await Main.openUri(filePath)
  await Editor.setSelections(new Uint32Array([0, 0, 0, 3, 0, 2, 0, 5]))
  await Editor.type('x')
  await Editor.shouldHaveText('xf')
}
