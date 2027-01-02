import { activate as activateExtensionApi, registerHoverProvider } from '@lvce-editor/api'

await activateExtensionApi()
registerHoverProvider({
  id: 'multiple-hover-b',
  languageId: 'multiple-hover',
  provideHover() {
    return { documentation: 'hover b' }
  },
})
