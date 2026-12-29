import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'find-widget-replace-all-preserve-case'

export const test: Test = async ({ Command, Editor, FileSystem, FindWidget, Main, Workspace }) => {
  // arrange
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.writeFile(
    `${tmpDir}/find-widget-replace-all-preserve-case.txt`,
    `Content 1
CONTENT 2
content 3`,
  )
  await Workspace.setUri(tmpDir)
  await Main.openUri(`${tmpDir}/find-widget-replace-all-preserve-case.txt`)
  await Editor.setSelections(new Uint32Array([0, 0, 0, 7]))
  await Editor.openFind()
  await FindWidget.setValue(`content`)
  await FindWidget.toggleReplace()
  await FindWidget.setReplaceValue('replaced')
  await FindWidget.togglePreserveCase()

  // act
  await FindWidget.replaceAll()

  // assert
  await Editor.shouldHaveText(`Replaced 1
REPLACED 2
replaced 3`)

  await Command.execute('Editor.undo')
  await Editor.shouldHaveText(`Content 1
CONTENT 2
content 3`)
}
