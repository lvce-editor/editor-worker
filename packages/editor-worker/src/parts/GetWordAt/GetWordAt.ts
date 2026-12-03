import * as Character from '../Character/Character.ts'

/* eslint-disable sonarjs/super-linear-regex */

const RE_WORD_START = /^[\w\-]+/

const RE_WORD_END = /[\w\-]+$/

export const getWordAt = (
  line: string,
  columnIndex: number,
): {
  word: string
} => {
  const before = line.slice(0, columnIndex)
  const matchBefore = RE_WORD_END.exec(before)
  const after = line.slice(columnIndex)
  const matchAfter = RE_WORD_START.exec(after)
  let word = Character.EmptyString
  if (matchBefore) {
    word += matchBefore[0]
  }
  if (matchAfter) {
    word += matchAfter[0]
  }
  return {
    word,
  }
}

export const getWordBefore = (line: string, columnIndex: number) => {
  const before = line.slice(0, columnIndex)
  const matchBefore = RE_WORD_END.exec(before)
  if (matchBefore) {
    return matchBefore[0]
  }
  return Character.EmptyString
}
