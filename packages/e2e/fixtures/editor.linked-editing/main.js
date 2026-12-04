import { activate as activateExtensionApi, registerLinkedEditingRangeProvider } from '@lvce-editor/api'

const provider = {
  id: 'linked-editing-test',
  languageId: 'linked-editing-test',
  provideLinkedEditingRanges(textDocument, offset) {
    const { text } = textDocument
    const open = /^<([a-z]*)>/.exec(text)
    const close = /<\/([a-z]*)>$/.exec(text)
    if (!open || !close || open[1] !== close[1]) {
      return undefined
    }
    const closeStart = close.index + 2
    const ranges = [
      { startOffset: 1, endOffset: 1 + open[1].length },
      { startOffset: closeStart, endOffset: closeStart + close[1].length },
    ]
    if (!ranges.some((range) => range.startOffset <= offset && offset <= range.endOffset)) {
      return undefined
    }
    return { ranges, wordPattern: '[a-z]+' }
  },
}

await activateExtensionApi()
registerLinkedEditingRangeProvider(provider)
