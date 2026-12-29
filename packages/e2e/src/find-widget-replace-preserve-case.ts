import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'find-widget-replace-preserve-case'

export const test: Test = async ({ Editor, FileSystem, FindWidget, Main, Workspace }) => {
  // arrange
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.writeFile(
    `${tmpDir}/find-widget-replace-preserve-case.txt`,
    `Content 1
Content 2`,
  )
  await Workspace.setUri(tmpDir)
  await Main.openUri(`${tmpDir}/find-widget-replace-preserve-case.txt`)
  await Editor.setSelections(new Uint32Array([0, 0, 0, 7]))
  await Editor.openFind()
  await FindWidget.setValue(`content`)
  await FindWidget.toggleReplace()
  await FindWidget.setReplaceValue('replaced')
  await FindWidget.togglePreserveCase()

  // act
  await FindWidget.replace()

  // assert
  await Editor.shouldHaveText(`Replaced 1
Content 2`)
}
