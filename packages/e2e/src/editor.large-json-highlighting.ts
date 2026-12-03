import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'editor.large-json-highlighting'

export const test: Test = async ({ Editor, expect, FileSystem, Locator, Main }) => {
  const tmpDir = await FileSystem.getTmpDir()
  const uri = `${tmpDir}/large-replay.json`
  const event = '    { "type": "message", "sequence": 123 },\n'
  const content = `{\n  "events": [\n${event.repeat(260_000)}    null\n  ],\n  "version": 1\n}\n`
  const events = Locator('.Token.JsonPropertyName', { hasText: 'events' })
  const version = Locator('.Token.JsonPropertyName', { hasText: 'version' })
  const versionNumber = Locator('.Token.Numeric', { hasText: '1' })

  await FileSystem.writeFile(uri, content)
  await Main.openUri(uri)
  await expect(events).toBeVisible()

  await Editor.setDeltaY(100_000_000)
  await expect(version).toBeVisible()
  await expect(versionNumber).toBeVisible()
}
