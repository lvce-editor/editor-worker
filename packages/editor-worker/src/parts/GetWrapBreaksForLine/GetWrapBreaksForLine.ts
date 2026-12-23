import * as TextSegmenter from '../TextSegmenter/TextSegmenter.ts'

export type MeasureUnit = (text: string) => number

// Lines can wrap after whitespace and around ideographs, which are written without spaces.
// Closing ideographic punctuation stays with the character before it.
const units =
  /[ \t]+|[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]\p{M}*[\u{3001}\u{3002}\u{300D}\u{300F}\u{FF01}\u{FF09}\u{FF0C}\u{FF1A}\u{FF1B}\u{FF1F}]*|[^ \t\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]+/gu
const simpleAscii = /^[\t -~]*$/

export const getUnits = (line: string): readonly string[] => line.match(units) || []

export const getGraphemes = (text: string): readonly string[] => {
  if (simpleAscii.test(text) || !TextSegmenter.supported()) {
    return [...text]
  }
  return Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text), ({ segment }) => segment)
}

export const isWhitespaceUnit = (unit: string): boolean => unit[0] === ' ' || unit[0] === '\t'

/**
Returns the start columns of the continuation rows of a line. Words move to the next row as a
whole, words wider than a row are split between graphemes.
*/
export const getWrapBreaksForLine = (line: string, wrapWidth: number, measure: MeasureUnit): readonly number[] => {
  const breaks: number[] = []
  let x = 0
  let column = 0
  let hasText = false
  const breakAt = (breakColumn: number): void => {
    breaks.push(breakColumn)
    x = 0
    hasText = false
  }
  for (const unit of getUnits(line)) {
    if (isWhitespaceUnit(unit)) {
      for (const character of unit) {
        // One whitespace character may hang over the edge, so that the next row starts with the next word.
        if (x > wrapWidth) {
          breakAt(column)
        }
        x += measure(character)
        column++
      }
      continue
    }
    const width = measure(unit)
    if (x > 0 && x + width > wrapWidth && (hasText || width <= wrapWidth)) {
      breakAt(column)
    }
    if (x + width <= wrapWidth) {
      x += width
      column += unit.length
      hasText = true
      continue
    }
    for (const grapheme of getGraphemes(unit)) {
      const graphemeWidth = measure(grapheme)
      if (x > 0 && x + graphemeWidth > wrapWidth) {
        breakAt(column)
      }
      x += graphemeWidth
      column += grapheme.length
      hasText = true
    }
  }
  return breaks
}
