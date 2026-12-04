import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.bidi-select-character-left-rtl'

export const test: Test = async ({ Editor, FileSystem, Main, Settings, Workspace }) => {
  await Settings.update({ 'editor.rtl': true })
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.writeFile(`${tmpDir}/file1.txt`, 'אבג')
  await Workspace.setUri(tmpDir)
  await Main.openUri(`${tmpDir}/file1.txt`)
  await Editor.setCursor(0, 0)

  await Editor.selectCharacterLeft()

  await Editor.shouldHaveSelections(new Uint32Array([0, 0, 0, 1]))
}
