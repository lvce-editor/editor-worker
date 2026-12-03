import { activate as activateExtensionApi, registerFoldingRangeProvider } from '@lvce-editor/api'

const getHeadingRanges = (lines) => {
  const ranges = []
  const open = []
  for (let row = 0; row < lines.length; row++) {
    const match = /^(#+) /.exec(lines[row])
    if (!match) {
      continue
    }
    const level = match[1].length
    while (open.length > 0 && open.at(-1).level >= level) {
      const heading = open.pop()
      ranges.push({ start: heading.row, end: row - 1, kind: 'region' })
    }
    open.push({ level, row })
  }
  for (const heading of open) {
    ranges.push({ start: heading.row, end: lines.length - 1, kind: 'region' })
  }
  return ranges.filter((range) => range.start < range.end)
}

const provider = {
  id: 'foldtest-folding-ranges',
  languageId: 'foldtest',
  provideFoldingRanges(textDocument) {
    if (textDocument.uri.endsWith('/error.foldtest')) {
      throw new Error('folding ranges failed')
    }
    if (textDocument.uri.endsWith('/empty.foldtest')) {
      return []
    }
    return getHeadingRanges(textDocument.text.split('\n'))
  },
}

await activateExtensionApi()
registerFoldingRangeProvider(provider)
