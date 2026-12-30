import { activate as activateExtensionApi, registerHoverProvider } from '@lvce-editor/api'

const provider = {
  id: 'mdsyntax-hover',
  languageId: 'mdsyntax',
  provideHover() {
    return {
      documentation: 'Example:\n\n```ts\nconst answer = 42\n```\n\n```unknown-language\nplain text\n```',
    }
  },
}

await activateExtensionApi()
registerHoverProvider(provider)
