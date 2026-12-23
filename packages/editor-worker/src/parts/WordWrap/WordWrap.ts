import * as Bidi from '../Bidi/Bidi.ts'
import { getFontKey } from '../GetFontKey/GetFontKey.ts'
import * as GetWrapBreaksForLine from '../GetWrapBreaksForLine/GetWrapBreaksForLine.ts'
import { isAscii } from '../IsAscii/IsAscii.ts'
import { measureTextWidths } from '../MeasureTextWidth/MeasureTextWidth.ts'

// Start columns of the continuation rows, only for rows that wrap.
export type WrapBreaks = Readonly<Record<number, readonly number[]>>

interface WrapCache {
  readonly breaksByLine: ReadonlyMap<string, readonly number[]>
  readonly font: string
  readonly lines: readonly string[]
  readonly widths: ReadonlyMap<string, number>
  readonly wrapBreaks: WrapBreaks | undefined
  readonly wrapWidth: number
}

// The vertical scroll bar is drawn on top of the text.
const verticalScrollBarWidth = 14
const minimumWrapColumns = 4

// Owned by the editor lifecycle, with only the wrapped lines of the current document retained.
const caches = new WeakMap<object, WrapCache>()

export const isEnabled = (editor: any): boolean => {
  return editor.wordWrap === true && !editor.largeFile && editor.width > 0 && editor.charWidth > 0
}

export const getWrapWidth = (editor: any): number => {
  const { charWidth, cursorWidth = 0, gutterWidth = 0, width } = editor
  return Math.max(width - gutterWidth - verticalScrollBarWidth - cursorWidth, charWidth * minimumWrapColumns)
}

const isFast = (editor: any, line: string): boolean => editor.isMonospaceFont && isAscii(line)

// The line widths of a monospace font assume that every character is as wide as an ASCII character,
// which is not the case for ideographs, emoji and other characters from fallback fonts.
const isWidthAccurate = (editor: any, line: string): boolean => {
  const { isMonospaceFont, rtl } = editor
  return !isMonospaceFont || isAscii(line) || Bidi.isBidi(line, rtl)
}

// Text that has not been measured yet, for example directly after an edit, is laid out with this
// estimate until the measured layout replaces it. It is exact for ASCII text in a monospace font.
const createEstimate = ({ charWidth, tabSize }: any): GetWrapBreaksForLine.MeasureUnit => {
  return (text) => (text === '\t' ? tabSize : text.length) * charWidth
}

const areBreaksEqual = (left: readonly number[] | undefined, right: readonly number[] | undefined): boolean => {
  if (left === right) {
    return true
  }
  return left !== undefined && right !== undefined && left.length === right.length && left.every((column, index) => column === right[index])
}

const reuseEqual = (previous: WrapBreaks | undefined, next: WrapBreaks | undefined): WrapBreaks | undefined => {
  if (!previous || !next) {
    return next
  }
  const previousKeys = Object.keys(previous)
  const nextKeys = Object.keys(next)
  return previousKeys.length === nextKeys.length && nextKeys.every((key) => areBreaksEqual(previous[Number(key)], next[Number(key)]))
    ? previous
    : next
}

const toWrapBreaks = (
  lines: readonly string[],
  getBreaks: (line: string) => readonly number[] | undefined,
  previous: WrapBreaks | undefined,
): WrapBreaks | undefined => {
  const result: Record<number, readonly number[]> = {}
  let hasBreaks = false
  for (let rowIndex = 0; rowIndex < lines.length; rowIndex++) {
    const breaks = getBreaks(lines[rowIndex])
    if (!(breaks && breaks.length > 0)) {
      continue
    }

    result[rowIndex] = breaks
    hasBreaks = true
  }
  return reuseEqual(previous, hasBreaks ? result : undefined)
}

const getOwner = (editor: any): object => editor.lifecycle || editor.lines

/**
Returns the wrapped rows of the editor, or undefined when no row wraps. Uses measured positions
from the last `updateWrapBreaks` call where they are available.
*/
export const getWrapBreaks = (editor: any): WrapBreaks | undefined => {
  if (!isEnabled(editor)) {
    return undefined
  }
  const { lines, wrapBreaks } = editor
  const wrapWidth = getWrapWidth(editor)
  const cached = caches.get(getOwner(editor))
  const cache = cached?.font === getFontKey(editor) ? cached : undefined
  const hasSameWidth = cache?.wrapWidth === wrapWidth
  if (cache && hasSameWidth && cache.lines === lines) {
    return reuseEqual(wrapBreaks, cache.wrapBreaks)
  }
  const estimate = createEstimate(editor)
  const getBreaks = (line: string): readonly number[] | undefined => {
    const measuredBreaks = hasSameWidth ? cache?.breaksByLine.get(line) : undefined
    if (measuredBreaks) {
      return measuredBreaks
    }
    const measuredWidth = cache?.widths.get(line)
    if (measuredWidth !== undefined && measuredWidth <= wrapWidth && isWidthAccurate(editor, line)) {
      return undefined
    }
    return GetWrapBreaksForLine.getWrapBreaksForLine(line, wrapWidth, estimate)
  }
  return toWrapBreaks(lines, getBreaks, wrapBreaks)
}

const measureMissing = async (editor: any, texts: ReadonlySet<string>, measured: Map<string, number>): Promise<void> => {
  const { charWidth, fontFamily, fontSize, fontWeight, letterSpacing, tabSize } = editor
  const missing = [...texts].filter((text) => !measured.has(text))
  if (missing.length === 0) {
    return
  }
  const expanded = missing.map((text) => (text === '\t' ? ' '.repeat(tabSize) : text))
  const widths = await measureTextWidths(expanded, fontWeight, fontSize, fontFamily, letterSpacing, false, charWidth)
  for (const [index, text] of missing.entries()) {
    measured.set(text, widths[index])
  }
}

const getMeasuredBreaks = async (
  editor: any,
  lines: readonly string[],
  wrapWidth: number,
): Promise<readonly (readonly [string, readonly number[]])[]> => {
  if (lines.length === 0) {
    return []
  }
  const measured = new Map<string, number>()
  const allUnits = new Set(lines.flatMap((line) => GetWrapBreaksForLine.getUnits(line)))
  const words = new Set(allUnits.values().filter((unit) => !GetWrapBreaksForLine.isWhitespaceUnit(unit)))
  await measureMissing(editor, new Set([' ', '\t', ...words]), measured)
  const graphemes = new Set<string>()
  const wideWords = words.values().filter((word) => measured.get(word)! > wrapWidth)
  for (const word of wideWords) {
    for (const grapheme of GetWrapBreaksForLine.getGraphemes(word)) {
      graphemes.add(grapheme)
    }
  }
  await measureMissing(editor, graphemes, measured)
  const estimate = createEstimate(editor)
  const measure = (text: string): number => measured.get(text) ?? estimate(text)
  return lines.map((line) => [line, GetWrapBreaksForLine.getWrapBreaksForLine(line, wrapWidth, measure)] as const)
}

/**
Measures the wrap positions of all lines that may be wider than the editor and caches them for `getWrapBreaks`.
*/
export const updateWrapBreaks = async (editor: any, gutterWidth: number, widths: ReadonlyMap<string, number>): Promise<void> => {
  if (!isEnabled(editor)) {
    return
  }
  const { lines } = editor
  const font = getFontKey(editor)
  const wrapWidth = getWrapWidth({ ...editor, gutterWidth })
  const owner = getOwner(editor)
  const previous = caches.get(owner)
  const previousBreaks = previous?.font === font && previous.wrapWidth === wrapWidth ? previous.breaksByLine : undefined
  const breaksByLine = new Map<string, readonly number[]>()
  const linesToMeasure = new Set<string>()
  const estimate = createEstimate(editor)
  for (const line of lines) {
    if (breaksByLine.has(line) || (widths.get(line)! <= wrapWidth && isWidthAccurate(editor, line))) {
      continue
    }
    const existing = previousBreaks?.get(line)
    if (existing) {
      breaksByLine.set(line, existing)
    } else if (isFast(editor, line)) {
      breaksByLine.set(line, GetWrapBreaksForLine.getWrapBreaksForLine(line, wrapWidth, estimate))
    } else {
      linesToMeasure.add(line)
    }
  }
  const measuredBreaks = await getMeasuredBreaks(editor, [...linesToMeasure], wrapWidth)
  for (const [line, breaks] of measuredBreaks) {
    breaksByLine.set(line, breaks)
  }
  caches.set(owner, {
    breaksByLine,
    font,
    lines,
    widths,
    wrapBreaks: toWrapBreaks(lines, (line) => breaksByLine.get(line), previous?.wrapBreaks),
    wrapWidth,
  })
}
