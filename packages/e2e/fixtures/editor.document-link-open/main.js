import { activate as activateExtensionApi, registerDocumentLinkProvider } from '@lvce-editor/api'

const linkText = 'other.txt'

const provider = {
  id: 'document-link-test',
  languageId: 'document-link-test',
  provideDocumentLinks(textDocument) {
    const startOffset = textDocument.text.indexOf(linkText)
    if (startOffset === -1) {
      return []
    }
    const directory = textDocument.uri.slice(0, textDocument.uri.lastIndexOf('/') + 1)
    return [
      {
        endOffset: startOffset + linkText.length,
        startOffset,
        target: directory + linkText,
      },
    ]
  },
}

await activateExtensionApi()
registerDocumentLinkProvider(provider)
