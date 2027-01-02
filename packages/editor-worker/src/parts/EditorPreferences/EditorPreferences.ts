import * as Logger from '../Logger/Logger.ts'
import * as Preferences from '../Preferences/Preferences.ts'

const getPreference = (key: string, applicationId?: string): Promise<any> =>
  applicationId === undefined ? Preferences.get(key) : Preferences.get(key, applicationId)

export const kLineHeight = 'editor.lineHeight'
export const kFontSize = 'editor.fontSize'
export const kFontFamily = 'editor.fontFamily'
export const kLetterSpacing = 'editor.letterSpacing'
export const kLinks = 'editor.links'
export const kTabSize = 'editor.tabSize'
export const kLineNumbers = 'editor.lineNumbers'
export const kHighlightActiveLineNumber = 'editor.highlightActiveLineNumber'
export const kQuickSuggestions = 'editor.quickSuggestions'
export const kAutoClosingQuotes = 'editor.autoClosingQuotes'
export const kAutoClosingBrackets = 'editor.autoClosingBrackets'
export const kFontWeight = 'editor.fontWeight'
export const kMinimapEnabled = 'editor.minimap.enabled'
export const kBreadcrumbsEnabled = 'breadcrumbs.enabled'
export const kMergeConflictActions = 'editor.mergeConflictActions'
export const kWordWrap = 'editor.wordWrap'
const kMinFontSize = 10
const kMaxFontSize = 100
const kMaxLineHeight = 100
const lastWarnings = new Map<string, unknown>()

const warnIfChanged = (setting: string, value: unknown, bound: number, direction: string) => {
  if (Object.is(lastWarnings.get(setting), value)) {
    return
  }
  lastWarnings.set(setting, value)
  Logger.warn(`[editor-worker] ${setting} value ${value} is too ${direction}; using ${bound}`)
}

// Normalizers take the raw preference value, so callers can read several preferences with one request.
export const normalizeAutoClosingBracketsEnabled = (value: unknown): boolean => {
  return Boolean(value)
}

export const normalizeAutoClosingQuotesEnabled = (value: unknown): boolean => {
  return Boolean(value)
}

export const normalizeQuickSuggestionsEnabled = (value: unknown): boolean => {
  return Boolean(value)
}

export const normalizeFontSize = (fontSize: unknown): number => {
  if (typeof fontSize !== 'number' || !Number.isFinite(fontSize)) {
    lastWarnings.delete(kFontSize)
    return 15
  }
  if (fontSize < kMinFontSize) {
    warnIfChanged(kFontSize, fontSize, kMinFontSize, 'small')
    return kMinFontSize
  }
  if (fontSize > kMaxFontSize) {
    warnIfChanged(kFontSize, fontSize, kMaxFontSize, 'large')
    return kMaxFontSize
  }
  lastWarnings.delete(kFontSize)
  return fontSize
}

// `fontSize` must already be normalized with normalizeFontSize.
export const normalizeRowHeight = (lineHeight: unknown, fontSize: number): number => {
  if (typeof lineHeight !== 'number' || lineHeight === 0 || !Number.isFinite(lineHeight)) {
    lastWarnings.delete(kLineHeight)
    return fontSize
  }
  if (lineHeight > kMaxLineHeight) {
    warnIfChanged(kLineHeight, lineHeight, kMaxLineHeight, 'large')
    return kMaxLineHeight
  }
  if (lineHeight < fontSize) {
    warnIfChanged(kLineHeight, lineHeight, fontSize, 'small')
    return fontSize
  }
  lastWarnings.delete(kLineHeight)
  return lineHeight
}

export const normalizeFontFamily = (value: unknown): string => {
  return (value as string) || 'Fira Code'
}

export const normalizeLetterSpacing = (value: unknown): number => {
  // if (!false) {
  //   return 0
  // }
  return (value as number) ?? 0.5
}

export const normalizeTabSize = (value: unknown): number => {
  return (value as number) || 2
}

export const normalizeLineNumbers = (value: unknown): boolean => {
  return (value as boolean) ?? false
}

export const normalizeHighlightActiveLineNumber = (value: unknown): boolean => {
  return (value as boolean) ?? true
}

export const normalizeFontWeight = (value: unknown): number => {
  return (value as number) ?? 400
}

export const normalizeMinimapEnabled = (value: unknown): boolean => {
  return (value as boolean) ?? false
}

export const normalizeBreadcrumbsEnabled = (value: unknown): boolean => {
  return (value as boolean) ?? false
}

export const normalizeMergeConflictActionsEnabled = (value: unknown): boolean => {
  return (value as boolean) ?? false
}

export const normalizeWordWrap = (value: unknown): boolean => {
  return value === 'on'
}

export const isAutoClosingBracketsEnabled = async (applicationId?: string) => {
  return normalizeAutoClosingBracketsEnabled(await getPreference(kAutoClosingBrackets, applicationId))
}

export const isAutoClosingQuotesEnabled = async (applicationId?: string) => {
  return normalizeAutoClosingQuotesEnabled(await getPreference(kAutoClosingQuotes, applicationId))
}

export const isQuickSuggestionsEnabled = async (applicationId?: string) => {
  return normalizeQuickSuggestionsEnabled(await getPreference(kQuickSuggestions, applicationId))
}

export const isAutoClosingTagsEnabled = async () => {
  return true
}

export const getRowHeight = async (applicationId?: string) => {
  const [lineHeight, fontSize] = await Promise.all([getPreference(kLineHeight, applicationId), getFontSize(applicationId)])
  return normalizeRowHeight(lineHeight, fontSize)
}

export const getFontSize = async (applicationId?: string) => {
  return normalizeFontSize(await getPreference(kFontSize, applicationId))
}

export const getFontFamily = async (applicationId?: string) => {
  return normalizeFontFamily(await getPreference(kFontFamily, applicationId))
}

export const getLetterSpacing = async (applicationId?: string) => {
  return normalizeLetterSpacing(await getPreference(kLetterSpacing, applicationId))
}

export const getTabSize = async (applicationId?: string) => {
  return normalizeTabSize(await getPreference(kTabSize, applicationId))
}

export const getLinks = async (applicationId?: string) => {
  return (await getPreference(kLinks, applicationId)) || false
}

export const getLineNumbers = async (applicationId?: string) => {
  return normalizeLineNumbers(await getPreference(kLineNumbers, applicationId))
}

export const getHighlightActiveLineNumber = async (applicationId?: string) => {
  return normalizeHighlightActiveLineNumber(await getPreference(kHighlightActiveLineNumber, applicationId))
}

export const getCompletionTriggerCharacters = async () => {
  return ['.', '/']
}

export const getFontWeight = async (applicationId?: string) => {
  return normalizeFontWeight(await getPreference(kFontWeight, applicationId))
}

export const getMinimapEnabled = async (applicationId?: string) => {
  return normalizeMinimapEnabled(await getPreference(kMinimapEnabled, applicationId))
}

export const getBreadcrumbsEnabled = async (applicationId?: string) => {
  return normalizeBreadcrumbsEnabled(await getPreference(kBreadcrumbsEnabled, applicationId))
}

export const getMergeConflictActionsEnabled = async (applicationId?: string) => {
  return normalizeMergeConflictActionsEnabled(await getPreference(kMergeConflictActions, applicationId))
}

export const getWordWrap = async (applicationId?: string): Promise<boolean> => {
  return normalizeWordWrap(await getPreference(kWordWrap, applicationId))
}
