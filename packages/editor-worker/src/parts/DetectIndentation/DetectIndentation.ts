export interface DetectedIndentation {
  readonly insertSpaces?: boolean
  readonly tabSize?: number
}

interface IndentationPreferences {
  readonly insertSpaces: boolean
  readonly tabSize: number
}

// Only the start of a file is scanned so that detection stays cheap for large files.
const MAX_LINES = 10_000
const MIN_INDENT_SIZE = 2
const MAX_INDENT_SIZE = 8

const isIndentCharacter = (character: string): boolean => character === ' ' || character === '\t'

const getLeadingWhitespaceLength = (line: string): number => {
  let length = 0
  while (length < line.length && isIndentCharacter(line[length])) {
    length++
  }
  return length
}

// Guesses the indentation style from the leading whitespace of the lines.
// Returns undefined when there is no indented line, so that the preferences apply.
// Unspecified fields are left to the preferences (for example, tabSize for tab-indented files).
export const detectIndentation = (lines: readonly string[]): DetectedIndentation | undefined => {
  let tabIndentedLines = 0
  let spaceIndentedLines = 0
  const indentSizeCounts: Record<number, number> = {}
  // The file starts at column zero, so a first indented line is compared against an indent of 0.
  let previousSpaces = 0
  const lineCount = Math.min(lines.length, MAX_LINES)
  for (let i = 0; i < lineCount; i++) {
    const line = lines[i]
    const leadingWhitespaceLength = getLeadingWhitespaceLength(line)
    if (leadingWhitespaceLength === line.length) {
      // Blank and whitespace-only lines carry no indentation information.
      continue
    }
    if (line[0] === '\t') {
      tabIndentedLines++
      previousSpaces = 0
      continue
    }
    if (leadingWhitespaceLength === 0) {
      previousSpaces = 0
      continue
    }
    spaceIndentedLines++
    // Differences of one space are usually alignment, such as the " *" of block comments, so they are ignored.
    const difference = Math.abs(leadingWhitespaceLength - previousSpaces)
    previousSpaces = leadingWhitespaceLength
    if (difference >= MIN_INDENT_SIZE && difference <= MAX_INDENT_SIZE) {
      indentSizeCounts[difference] = (indentSizeCounts[difference] ?? 0) + 1
    }
  }
  if (tabIndentedLines === 0 && spaceIndentedLines === 0) {
    return undefined
  }
  if (tabIndentedLines > spaceIndentedLines) {
    return { insertSpaces: false }
  }
  let tabSize = 0
  let tabSizeCount = 0
  for (let size = MIN_INDENT_SIZE; size <= MAX_INDENT_SIZE; size++) {
    const count = indentSizeCounts[size] ?? 0
    if (count <= tabSizeCount) {
      continue
    }
    tabSize = size
    tabSizeCount = count
  }
  return tabSize ? { insertSpaces: true, tabSize } : { insertSpaces: true }
}

// Uses the detected values where present and the preference values otherwise.
export const applyDetectedIndentation = <T extends IndentationPreferences>(preferences: T, detected: DetectedIndentation | undefined): T => {
  if (!detected) {
    return preferences
  }
  return {
    ...preferences,
    insertSpaces: detected.insertSpaces ?? preferences.insertSpaces,
    tabSize: detected.tabSize ?? preferences.tabSize,
  }
}
