import { activate as activateExtensionApi, registerHoverProvider } from '@lvce-editor/api'

const provider = {
  id: 'swh-hover',
  languageId: 'swh',
  provideHover() {
    return {
      displayString: 'any',
      displayStringLanguageId: 'typescript',
    }
  },
}

await activateExtensionApi()
registerHoverProvider(provider)
