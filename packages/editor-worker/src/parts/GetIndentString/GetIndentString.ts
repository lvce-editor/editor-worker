interface IndentOptions {
  readonly insertSpaces?: boolean | null
  readonly tabSize?: number
}

export const getIndentString = ({ insertSpaces, tabSize }: IndentOptions): string => {
  const useTabs = insertSpaces === false
  const indentCharacter = useTabs ? '\t' : ' '
  const indentWidth = useTabs ? 1 : tabSize || 2
  return indentCharacter.repeat(indentWidth)
}
