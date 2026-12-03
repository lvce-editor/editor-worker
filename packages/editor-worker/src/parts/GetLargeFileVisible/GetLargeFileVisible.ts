import type { EditorState } from '../State/State.ts'

// Valid JSON strings cannot cross line breaks. Classify each short visible line
// independently so jumping to the end of a large file needs no tokenizer state.
const maxJsonLineLength = 4096
const jsonTokens =
  /(?<property>"(?:[^"\\]|\\.)*"(?= *:))|(?<string>"(?:[^"\\]|\\.)*(?:"|$))|(?<number>-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?)|(?<constant>true|false|null)|(?<punctuation>[{}\[\],:])| +|./gsu
const jsonTokenClasses = {
  constant: 'Token LanguageConstant',
  number: 'Token Numeric',
  property: 'Token JsonPropertyName',
  punctuation: 'Token Punctuation',
  string: 'Token JsonPropertyValueString',
}

const jsonTokenKinds = Object.keys(jsonTokenClasses) as (keyof typeof jsonTokenClasses)[]

const getVisibleJson = (line: string, tabSize: number, firstColumn: number, lastColumn: number): string[] => {
  const tab = ' '.repeat(Math.max(1, tabSize))
  const text = line.replaceAll('\t', () => tab)
  const result: string[] = []
  for (const match of text.matchAll(jsonTokens)) {
    const start = match.index
    if (start >= lastColumn) {
      break
    }
    const end = start + match[0].length
    if (end > firstColumn) {
      const kind = jsonTokenKinds.find((key) => match.groups?.[key] !== undefined)
      result.push(text.slice(Math.max(start, firstColumn), Math.min(end, lastColumn)), kind ? jsonTokenClasses[kind] : 'Token Text')
    }
  }
  return result
}

// Large files have no token cache. Only materialize the text inside the horizontal viewport.
export const getLargeFileVisible = (editor: EditorState): { differences: number[]; textInfos: string[][] } => {
  const { deltaX, languageId, lines, tabSize, visibleLineIndices, width } = editor
  const charWidth = editor.charWidth || 8
  const firstColumn = Math.max(0, Math.floor(deltaX / charWidth))
  const lastColumn = firstColumn + Math.ceil(width / charWidth) + 2
  const textInfos: string[][] = []
  const differences: number[] = []
  for (const row of visibleLineIndices) {
    const line = lines[row]
    differences.push(firstColumn * charWidth - deltaX)
    if (languageId === 'json' && line.length <= maxJsonLineLength) {
      textInfos.push(getVisibleJson(line, tabSize, firstColumn, lastColumn))
      continue
    }
    let text = ''
    if (line.includes('\t')) {
      let column = 0
      for (let index = 0; index < line.length && column < lastColumn; index++) {
        const character = line[index]
        const length = character === '\t' ? Math.max(1, tabSize) : 1
        const end = column + length
        if (end > firstColumn) {
          text += character === '\t' ? ' '.repeat(Math.min(end, lastColumn) - Math.max(column, firstColumn)) : character
        }
        column = end
      }
    } else {
      text = line.slice(firstColumn, lastColumn)
    }
    textInfos.push([text, 'Token Text'])
  }
  return { differences, textInfos }
}
