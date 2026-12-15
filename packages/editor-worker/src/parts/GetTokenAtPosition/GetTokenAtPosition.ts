export interface TokenAtPosition {
  readonly endColumn: number
  readonly startColumn: number
  readonly text: string
  readonly typeName: string
}

/**
Finds the token covering a column of a line.

`tokens` is the flat `[type, length, type, length, ...]` array produced by a tokenizer.
A column at the end of the line refers to the character before it, so a cursor
placed after the last token still inspects that token. Returns `undefined` for an
empty line, a column outside the line, or a token array that does not cover the text.
*/
export const getTokenAtPosition = (
  line: string,
  tokens: readonly number[],
  columnIndex: number,
  tokenMap: Record<number, string>,
): TokenAtPosition | undefined => {
  if (line.length === 0 || columnIndex < 0 || columnIndex > line.length) {
    return undefined
  }
  const characterIndex = columnIndex === line.length ? columnIndex - 1 : columnIndex
  let startColumn = 0
  for (let i = 0; i + 1 < tokens.length; i += 2) {
    const endColumn = startColumn + tokens[i + 1]
    if (characterIndex >= startColumn && characterIndex < endColumn) {
      return {
        endColumn,
        startColumn,
        text: line.slice(startColumn, endColumn),
        typeName: tokenMap[tokens[i]] || 'Unknown',
      }
    }
    startColumn = endColumn
  }
  return undefined
}
