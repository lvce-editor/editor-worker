import * as EditorPreferences from '../EditorPreferences/EditorPreferences.ts'
import * as Preferences from '../Preferences/Preferences.ts'

export const toggleWordWrap = async (): Promise<void> => {
  const wordWrap = await EditorPreferences.getWordWrap()
  await Preferences.update({
    'editor.wordWrap': wordWrap ? 'off' : 'on',
  })
}
