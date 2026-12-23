import { beforeEach, expect, jest, test } from '@jest/globals'

const getWordWrap = jest.fn<() => Promise<boolean>>()
const update = jest.fn<(settings: Record<string, unknown>) => Promise<void>>()

jest.unstable_mockModule('../src/parts/EditorPreferences/EditorPreferences.ts', () => ({
  getWordWrap,
}))

jest.unstable_mockModule('../src/parts/Preferences/Preferences.ts', () => ({
  update,
}))

const { toggleWordWrap } = await import('../src/parts/ToggleWordWrap/ToggleWordWrap.ts')

beforeEach(() => {
  getWordWrap.mockReset()
  update.mockReset()
})

test('enables word wrap when disabled', async () => {
  getWordWrap.mockResolvedValue(false)

  await toggleWordWrap()

  expect(update).toHaveBeenCalledWith({
    'editor.wordWrap': 'on',
  })
})

test('disables word wrap when enabled', async () => {
  getWordWrap.mockResolvedValue(true)

  await toggleWordWrap()

  expect(update).toHaveBeenCalledWith({
    'editor.wordWrap': 'off',
  })
})
