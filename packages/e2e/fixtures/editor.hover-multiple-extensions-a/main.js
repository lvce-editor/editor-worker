import { activate as activateExtensionApi, registerHoverProvider } from '@lvce-editor/api'

await activateExtensionApi()
registerHoverProvider({
  id: 'multiple-hover-a',
  languageId: 'multiple-hover',
  async provideHover(_textDocument, offset) {
    if (offset > 5) {
      throw new Error('hover a failed')
    }
    // Answers after the other extension, but is still shown first
    await new Promise((resolve) => setTimeout(resolve, 100))
    return { documentation: 'hover a' }
  },
})
