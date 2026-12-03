const RE_WHITESPACE = /^\s+/

// TODO this doesn't belong here
export const getIndent = (line: string) => {
  const whitespaceMatch = RE_WHITESPACE.exec(line)
  if (!whitespaceMatch) {
    return ''
  }
  return whitespaceMatch[0]
}
