import { beforeEach, expect, jest, test } from '@jest/globals'

const getBreadcrumbsEnabled = jest.fn<() => Promise<boolean>>()
const update = jest.fn<(settings: Record<string, unknown>) => Promise<void>>()

jest.unstable_mockModule('../src/parts/EditorPreferences/EditorPreferences.ts', () => ({
  getBreadcrumbsEnabled,
}))

jest.unstable_mockModule('../src/parts/Preferences/Preferences.ts', () => ({
  update,
}))

const { toggleBreadcrumbs } = await import('../src/parts/ToggleBreadcrumbs/ToggleBreadcrumbs.ts')

beforeEach(() => {
  getBreadcrumbsEnabled.mockReset()
  update.mockReset()
})

test('enables breadcrumbs when disabled', async () => {
  getBreadcrumbsEnabled.mockResolvedValue(false)

  await toggleBreadcrumbs()

  expect(update).toHaveBeenCalledWith({
    'breadcrumbs.enabled': true,
  })
})

test('disables breadcrumbs when enabled', async () => {
  getBreadcrumbsEnabled.mockResolvedValue(true)

  await toggleBreadcrumbs()

  expect(update).toHaveBeenCalledWith({
    'breadcrumbs.enabled': false,
  })
})
