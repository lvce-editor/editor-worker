export interface SnippetTabStop {
  readonly endOffset: number
  readonly index: number
  readonly startOffset: number
}

export interface ParsedSnippet {
  readonly tabStops: readonly SnippetTabStop[]
  readonly text: string
}

interface ParseResult extends ParsedSnippet {
  readonly closed: boolean
  readonly end: number
}

const placeholderRegex = /\$(?:(\d+)|\{(\d+)([:}]))/y
const escapableCharacters = '$}\\'

const parse = (snippet: string, start: number, isDefaultText: boolean): ParseResult => {
  const tabStops: SnippetTabStop[] = []
  let text = ''
  let i = start
  while (i < snippet.length) {
    const character = snippet[i]
    if (character === '\\' && i + 1 < snippet.length && escapableCharacters.includes(snippet[i + 1])) {
      text += snippet[i + 1]
      i += 2
      continue
    }
    if (character === '}' && isDefaultText) {
      return { closed: true, end: i + 1, tabStops, text }
    }
    placeholderRegex.lastIndex = i
    const match = placeholderRegex.exec(snippet)
    if (!match) {
      text += character
      i++
      continue
    }
    const startOffset = text.length
    const [placeholder, simpleIndex, bracedIndex, separator] = match
    let next = i + placeholder.length
    if (separator === ':') {
      const defaultText = parse(snippet, next, true)
      if (!defaultText.closed) {
        if (isDefaultText) {
          return defaultText
        }
        // Without a closing brace this is not a placeholder.
        text += character
        i++
        continue
      }
      text += defaultText.text
      next = defaultText.end
    }
    tabStops.push({ endOffset: text.length, index: Number(simpleIndex ?? bracedIndex), startOffset })
    i = next
  }
  return { closed: false, end: i, tabStops, text }
}

/**
Supports `$1`, `${1}` and `${1:default}`. A backslash escapes `$`, `}` and `\`.
Placeholders inside of a default text only contribute their text. Anything else,
for example variables and choices, is kept as text.
*/
export const parseSnippet = (snippet: string): ParsedSnippet => {
  const { tabStops, text } = parse(snippet, 0, false)
  return { tabStops, text }
}
