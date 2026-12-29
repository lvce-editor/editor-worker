import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'find-widget-replace-with-regex'

export const test: Test = async ({ Editor, FileSystem, FindWidget, Main, Workspace }) => {
  // arrange
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.writeFile(`${tmpDir}/find-widget-replace-with-regex.txt`, `v22.14.0`)
  await Workspace.setUri(tmpDir)
  await Main.openUri(`${tmpDir}/find-widget-replace-with-regex.txt`)
  await Editor.setSelections(new Uint32Array([0, 0, 0, 7]))
  await Editor.openFind()
  await FindWidget.setValue(`v.*`)
  await FindWidget.toggleReplace()
  await FindWidget.setReplaceValue('v24')
  await FindWidget.toggleUseRegularExpression()

  // act
  await FindWidget.replace()

  // assert
  await Editor.shouldHaveText(`v24`)
}
