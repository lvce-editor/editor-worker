import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.paste-text-into-middle-of-line'

export const test: Test = async ({ Editor, FileSystem, Main, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  const filePath = `${tmpDir}/file1.txt`
  await FileSystem.writeFile(filePath, 'abc')
  await Workspace.setUri(tmpDir)
  await Main.openUri(filePath)
  await Editor.setCursor(0, 1)
  await Editor.pasteText('XY')
  await Editor.shouldHaveText('aXYbc')
  await Editor.shouldHaveSelections(new Uint32Array([0, 3, 0, 3]))
}
