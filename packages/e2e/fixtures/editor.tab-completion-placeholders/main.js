import { activate as activateExtensionApi, registerTabCompletionProvider } from '@lvce-editor/api'

const provider = {
  id: 'tab-completion-placeholders-test',
  languageId: 'tab-completion-placeholders-test',
  provideTabCompletion(textDocument, offset) {
    if (!textDocument.text.slice(0, offset).endsWith('link')) {
      return undefined
    }
    return {
      deleted: 4,
      inserted: '<a href="${1:url}">${2:text}</a>$3',
      type: 2,
    }
  },
}

await activateExtensionApi()
registerTabCompletionProvider(provider)
