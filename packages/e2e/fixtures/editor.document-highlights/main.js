import { activate as activateExtensionApi, registerDocumentHighlightProvider } from '@lvce-editor/api'

const getTagNameRanges = (text) => {
  const ranges = []
  for (const match of text.matchAll(/<\/?([a-z]+)/g)) {
    const startOffset = match.index + match[0].length - match[1].length
    ranges.push({ endOffset: startOffset + match[1].length, name: match[1], startOffset })
  }
  return ranges
}

const provider = {
  id: 'document-highlights-test',
  languageId: 'document-highlights-test',
  provideDocumentHighlights(textDocument, offset) {
    const ranges = getTagNameRanges(textDocument.text)
    const current = ranges.find((range) => range.startOffset <= offset && offset <= range.endOffset)
    if (!current) {
      return []
    }
    return ranges.filter((range) => range.name === current.name).map(({ endOffset, startOffset }) => ({ endOffset, kind: 'text', startOffset }))
  },
}

await activateExtensionApi()
registerDocumentHighlightProvider(provider)
