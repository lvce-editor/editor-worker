import type { Test } from '@lvce-editor/test-with-playwright'

// Requires the integrated editor and extension host to load the provider fixture.
export const skip = true

export const name = 'sample.diagnostic-provider-empty'

export const test: Test = async ({ expect, Extension, FileSystem, Locator, Main, Panel, Workspace }) => {
  // arrange
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.writeFile(`${tmpDir}/test.xyz`, `abcdefgh`)
  await using _extension = await Extension.addWebExtension(import.meta.resolve(`../fixtures/${name}`))
  await Workspace.setUri(tmpDir)
  await Main.openUri(`${tmpDir}/test.xyz`)

  // act
  // @ts-ignore
  await Panel.open()

  // assert
  const problems = Locator(`.Viewlet.Problems`)
  await expect(problems).toBeVisible()
  await expect(problems).toHaveText('No problems have been detected in the workspace.')
}
