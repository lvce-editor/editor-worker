import type { Test } from '@lvce-editor/test-with-playwright'
// manual accessibility tests

// open find widget
// nvda says:  ""
// windows narrator says:  ""
// orca says: "leaving main content, find entry line, 1 of 100 found for line"

// focus next item
// nvda says:  ""
// windows narrator says:  ""
// orca says:  "2 of 100 found for line"

// no results
// nvda says:  ""
// windows narrator says:  ""
// orca says:  ""

// button: focus previous
// nvda says:  ""
// windows narrator says:  ""
// orca says:  "previous match, push button"

// button: focus next
// nvda says:  ""
// windows narrator says:  ""
// orca says:  "next match, push button"

// button: close
// nvda says:  ""
// windows narrator says:  ""
// orca says:  "close, push button"

export const name = 'find-widget-accessibility'

export const test: Test = async ({ Editor, expect, FileSystem, FindWidget, Locator, Main, Workspace }) => {
  // arrange
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.writeFile(
    `${tmpDir}/file1.txt`,
    `content 1
content 2`,
  )
  await Workspace.setUri(tmpDir)
  await Main.openUri(`${tmpDir}/file1.txt`)
  await new Promise((resolve) => setTimeout(resolve, 100))

  // act
  await Editor.setSelections(new Uint32Array([0, 0, 0, 7]))
  await Editor.openFind()

  // assert
  const findWidgetInput = Locator('.FindWidget .MultilineInputBox')
  await expect(findWidgetInput).toBeVisible()
  await expect(findWidgetInput).toBeFocused()
  await expect(findWidgetInput).toHaveAttribute('placeholder', 'Find')
  const findWidgetButtonFocusPrevious = Locator('.FindWidget [name="FocusPrevious"]')
  await expect(findWidgetButtonFocusPrevious).toHaveAttribute('title', 'Previous Match')
  const findWidgetButtonFocusNext = Locator('.FindWidget [name="FocusNext"]')
  await expect(findWidgetButtonFocusNext).toHaveAttribute('title', 'Next Match')
  const findWidgetButtonClose = Locator('.FindWidget [name="Close"]')
  await expect(findWidgetButtonClose).toHaveAttribute('title', 'Close')
  await FindWidget.close()
  await expect(findWidgetInput).toBeHidden()
}
