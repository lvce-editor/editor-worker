import type { DocumentLink } from '../DocumentLink/DocumentLink.ts'
import type { Link } from './Link.js'
import * as DecorationType from '../DecorationType/DecorationType.ts'
import { getRegexMatches } from './getRegexMatches.ts'

// URL matching regex pattern - matches common URL schemes
// Supports: http://, https://, ftp://, ftps://, file://
// Also matches URLs without explicit scheme (www.example.com)
// Excludes trailing quotes which are commonly used in JSON strings
const URL_PATTERN = /(?:https?|ftps?|file):\/\/[^\s"']+|www\.[^\s"']+/g

// Regex to check if URL has a scheme (http://, https://, ftp://, etc.)
const HAS_SCHEME_PATTERN = /^(?:https?|ftp|ftps|file):\/\//

// Regex to check if URL starts with www.
const HAS_WWW_PATTERN = /^www\./

const TEMPLATE_EXPRESSION_START = '${'

const TRAILING_SENTENCE_PUNCTUATION = '.,;:!?'

const OPENING_DELIMITER_MAP: Record<string, string> = {
  ')': '(',
  ']': '[',
  '}': '{',
  '>': '<',
}

const hasUnmatchedClosingDelimiter = (url: string, closingDelimiter: string): boolean => {
  const openingDelimiter = OPENING_DELIMITER_MAP[closingDelimiter]
  let balance = 0
  for (const char of url) {
    if (char === openingDelimiter) {
      balance++
    } else if (char === closingDelimiter) {
      balance--
    }
  }
  return balance < 0
}

const trimTrailingPunctuation = (url: string): string => {
  let trimmed = url
  while (trimmed.length > 0) {
    const lastChar = trimmed.at(-1)
    if (!lastChar) {
      break
    }
    if (TRAILING_SENTENCE_PUNCTUATION.includes(lastChar)) {
      trimmed = trimmed.slice(0, -1)
      continue
    }
    if (lastChar in OPENING_DELIMITER_MAP && hasUnmatchedClosingDelimiter(trimmed, lastChar)) {
      trimmed = trimmed.slice(0, -1)
      continue
    }
    break
  }
  return trimmed
}

/**
Detects links in a given text and returns their positions
@param text The text to scan for links
@returns Array of links with their start position and length
*/
export const detectLinks = (text: string): Link[] => {
  const matches = getRegexMatches(text, URL_PATTERN)
  const links: Link[] = []

  for (const match of matches) {
    const url = trimTrailingPunctuation(match[0])
    // Only consider static links with a scheme or www prefix.
    if (!url.includes(TEMPLATE_EXPRESSION_START) && (HAS_SCHEME_PATTERN.test(url) || HAS_WWW_PATTERN.test(url))) {
      links.push({
        length: url.length,
        start: match.index ?? 0,
      })
    }
  }

  return links
}

interface LinkRange {
  readonly length: number
  readonly offset: number
}

const isValidPosition = (lines: readonly string[], rowIndex: number, columnIndex: number): boolean =>
  rowIndex >= 0 && rowIndex < lines.length && columnIndex >= 0 && columnIndex <= lines[rowIndex].length

/**
Converts the provider links stored on the editor into document offset ranges.
*/
const getProviderLinkRanges = (editor: any): readonly (LinkRange & { readonly link: DocumentLink })[] => {
  const { documentLinks, lines } = editor
  if (!documentLinks || documentLinks.length === 0) {
    return []
  }
  const lineOffsets: number[] = []
  let offset = 0
  for (const line of lines) {
    lineOffsets.push(offset)
    offset += line.length + 1
  }
  const ranges: (LinkRange & { readonly link: DocumentLink })[] = []
  for (const link of documentLinks as readonly DocumentLink[]) {
    if (!isValidPosition(lines, link.rowIndex, link.columnIndex) || !isValidPosition(lines, link.endRowIndex, link.endColumnIndex)) {
      continue
    }
    const startOffset = lineOffsets[link.rowIndex] + link.columnIndex
    const endOffset = lineOffsets[link.endRowIndex] + link.endColumnIndex
    if (endOffset > startOffset) {
      ranges.push({ length: endOffset - startOffset, link, offset: startOffset })
    }
  }
  return ranges.toSorted((a, b) => a.offset - b.offset)
}

const overlapsAny = (offset: number, length: number, ranges: readonly LinkRange[]): boolean =>
  ranges.some((range) => offset < range.offset + range.length && range.offset < offset + length)

/**
Detects all links in an editor and returns them as decorations.
Links from document link providers take precedence over overlapping regex-detected links.
@param editor The editor containing lines to scan
@returns Flat array of decorations in format [offset, length, type, modifiers, ...]
*/
export const detectAllLinksAsDecorations = (editor: any): number[] => {
  const decorations: number[] = []
  if (editor.largeFile) {
    return decorations
  }
  const { lines } = editor
  const providerRanges = getProviderLinkRanges(editor)
  const ranges: LinkRange[] = [...providerRanges]
  let offset = 0

  for (const line of lines) {
    const links = detectLinks(line)
    for (const link of links) {
      const linkOffset = offset + link.start
      if (providerRanges.length > 0 && overlapsAny(linkOffset, link.length, providerRanges)) {
        continue
      }
      ranges.push({ length: link.length, offset: linkOffset })
    }
    offset += line.length + 1 // +1 for newline
  }

  const sortedRanges = providerRanges.length > 0 ? ranges.toSorted((a, b) => a.offset - b.offset) : ranges
  for (const range of sortedRanges) {
    // Add link decoration: offset, length, type, modifiers
    decorations.push(range.offset, range.length, DecorationType.Link, 0)
  }

  return decorations
}

/**
Gets the document link from a document link provider at a given offset
@param editor The editor
@param offset The offset in the document
@returns The provider link at the offset, or undefined
*/
export const getDocumentLinkAtOffset = (editor: any, offset: number): DocumentLink | undefined => {
  if (editor.largeFile) {
    return undefined
  }
  for (const range of getProviderLinkRanges(editor)) {
    if (offset >= range.offset && offset < range.offset + range.length) {
      return range.link
    }
  }
  return undefined
}

/**
Gets the document range of the URL link decoration at a given offset
@param editor The editor
@param offset The offset in the document
@returns The start offset and length of the link, or undefined when the offset is not on a link
*/
export const getLinkRangeAtOffset = (editor: any, offset: number): LinkRange | undefined => {
  const { decorations } = editor

  // Iterate through decorations in groups of 4 (offset, length, type, modifiers)
  for (let i = 0; i < decorations.length; i += 4) {
    const decorationOffset = decorations[i]
    const decorationLength = decorations[i + 1]
    const decorationType = decorations[i + 2]

    // Check if this decoration is a link and if the offset falls within it
    const isLinkAtOffset = decorationType === DecorationType.Link && offset >= decorationOffset && offset < decorationOffset + decorationLength
    if (isLinkAtOffset) {
      return { length: decorationLength, offset: decorationOffset }
    }
  }

  return undefined
}

/**
Gets the URL text at a given offset in the editor if it's a link
@param editor The editor
@param offset The offset in the document
@returns The URL string if the offset is on a link, or undefined
*/
export const getUrlAtOffset = (editor: any, offset: number): string | undefined => {
  const { lines } = editor
  const linkRange = getLinkRangeAtOffset(editor, offset)
  if (!linkRange) {
    return undefined
  }
  // Extract the URL text from the editor content
  let currentOffset = 0
  for (const line of lines) {
    const lineLength = line.length + 1 // +1 for newline
    if (currentOffset + lineLength > linkRange.offset) {
      // The link starts in this line
      const linkStartInLine = linkRange.offset - currentOffset
      return line.slice(linkStartInLine, linkStartInLine + linkRange.length)
    }
    currentOffset += lineLength
  }
  return undefined
}
