import * as EditorPreferences from '../EditorPreferences/EditorPreferences.ts'
import * as Preferences from '../Preferences/Preferences.ts'

export const toggleBreadcrumbs = async (): Promise<void> => {
  const breadcrumbsEnabled = await EditorPreferences.getBreadcrumbsEnabled()
  await Preferences.update({
    'breadcrumbs.enabled': !breadcrumbsEnabled,
  })
}
