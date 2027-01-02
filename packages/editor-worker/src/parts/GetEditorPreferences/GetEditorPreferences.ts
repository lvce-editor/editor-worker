import * as EditorPreferences from '../EditorPreferences/EditorPreferences.ts'
import * as Preferences from '../Preferences/Preferences.ts'

const DEFAULT_HOVER_DELAY = 200
const DEFAULT_CODE_LENS_DELAY = 500
const MAX_CODE_LENS_DELAY = 10_000
const DEFAULT_MESSAGE_DELAY = 3000
const MAX_MESSAGE_DELAY = 10_000
const DEFAULT_SELECTED_TEXT_OCCURRENCE_MATCHING = 'caseSensitive'
const DEFAULT_HORIZONTAL_VIRTUALIZATION_THRESHOLD = 500

const getSelectedTextOccurrenceMatching = (value: unknown): string => {
  return value === 'caseInsensitive' ? value : DEFAULT_SELECTED_TEXT_OCCURRENCE_MATCHING
}

const getFormatActions = (value: unknown): 'pre-save' | 'post-save' => {
  return value === 'pre-save' ? 'pre-save' : 'post-save'
}

const getHoverDelay = (value: unknown): number => {
  const delay = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(delay) || delay < 0) {
    return DEFAULT_HOVER_DELAY
  }
  return delay
}

const getCodeLensDelay = (value: unknown): number => {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > MAX_CODE_LENS_DELAY) {
    return DEFAULT_CODE_LENS_DELAY
  }
  return value
}

const getMessageDelay = (value: unknown): number => {
  const delay = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(delay) || delay < 0 || delay > MAX_MESSAGE_DELAY) {
    return DEFAULT_MESSAGE_DELAY
  }
  return delay
}

const getHorizontalVirtualizationThreshold = (value: unknown): number => {
  const threshold = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(threshold) || threshold < 0 || threshold > 100_000) {
    return DEFAULT_HORIZONTAL_VIRTUALIZATION_THRESHOLD
  }
  return Math.floor(threshold)
}

// Every preference that getEditorPreferences needs, read with one Preferences.getMany request.
// The order of this list must match the destructuring below.
const getEditorPreferenceKeys = (): readonly string[] => [
  'editor.diagnostics',
  EditorPreferences.kFontFamily,
  EditorPreferences.kFontSize,
  EditorPreferences.kFontWeight,
  'editor.formatOnSave',
  'editor.formatActions',
  'editor.hover',
  'editor.hoverDelay',
  'editor.horizontalVirtualizationThreshold',
  'editor.messageDelay',
  EditorPreferences.kAutoClosingBrackets,
  EditorPreferences.kAutoClosingQuotes,
  EditorPreferences.kQuickSuggestions,
  EditorPreferences.kLineNumbers,
  EditorPreferences.kHighlightActiveLineNumber,
  EditorPreferences.kLineHeight,
  EditorPreferences.kTabSize,
  EditorPreferences.kLetterSpacing,
  EditorPreferences.kMinimapEnabled,
  EditorPreferences.kMergeConflictActions,
  'editor.rtl',
  EditorPreferences.kBreadcrumbsEnabled,
  'editor.codeLens',
  'editor.extensionCodeLens',
  'editor.codeLensDelay',
  'editor.occurrencesHighlight',
  'editor.insertSpaces',
  'editor.dragAndDrop',
  'editor.roundedSelection',
  'editor.combineWhitespaceTokens',
  'editor.selectedTextOccurrenceMatching',
  'editor.disableMonospaceOptimizations',
  'editor.syntaxHighlightingCache',
  'editor.linkedEditing',
  EditorPreferences.kWordWrap,
  'editor.detectIndentation',
]

export const getEditorPreferences = async (applicationId?: string) => {
  const [
    diagnosticsEnabled,
    fontFamilyRaw,
    fontSizeRaw,
    fontWeightRaw,
    formatOnSave,
    formatActions,
    hoverEnabled,
    hoverDelay,
    horizontalVirtualizationThreshold,
    messageDelay,
    autoClosingBracketsRaw,
    autoClosingQuotesRaw,
    quickSuggestionsRaw,
    lineNumbersRaw,
    highlightActiveLineNumberRaw,
    lineHeightRaw,
    tabSizeRaw,
    letterSpacingRaw,
    minimapEnabledRaw,
    mergeConflictActionsRaw,
    rtl,
    breadcrumbsEnabledRaw,
    codeLensEnabled,
    legacyCodeLensEnabled,
    codeLensDelay,
    occurrencesHighlight,
    insertSpaces,
    dragAndDropEnabled,
    roundedSelection,
    combineWhitespaceTokens,
    selectedTextOccurrenceMatchingRaw,
    disableMonospaceOptimizations,
    syntaxHighlightingCacheEnabled,
    linkedEditingEnabled,
    wordWrapRaw,
    detectIndentation,
  ] = await Preferences.getMany(getEditorPreferenceKeys(), applicationId)
  const fontSize = EditorPreferences.normalizeFontSize(fontSizeRaw)
  return {
    breadcrumbsEnabled: EditorPreferences.normalizeBreadcrumbsEnabled(breadcrumbsEnabledRaw),
    codeLensDelay: getCodeLensDelay(codeLensDelay),
    codeLensEnabled: (codeLensEnabled ?? legacyCodeLensEnabled) === true,
    combineWhitespaceTokens: combineWhitespaceTokens ?? true,
    completionTriggerCharacters: await EditorPreferences.getCompletionTriggerCharacters(),
    detectIndentation: detectIndentation !== false && detectIndentation !== 'false',
    diagnosticsEnabled: diagnosticsEnabled ?? false,
    disableMonospaceOptimizations: disableMonospaceOptimizations === true,
    documentHighlightsEnabled: occurrencesHighlight !== false && occurrencesHighlight !== 'false',
    dragAndDropEnabled: dragAndDropEnabled ?? true,
    fontFamily: EditorPreferences.normalizeFontFamily(fontFamilyRaw),
    fontSize,
    fontWeight: EditorPreferences.normalizeFontWeight(fontWeightRaw),
    formatActions: getFormatActions(formatActions),
    formatOnSave: formatOnSave ?? false,
    highlightActiveLineNumber: EditorPreferences.normalizeHighlightActiveLineNumber(highlightActiveLineNumberRaw),
    horizontalVirtualizationThreshold: getHorizontalVirtualizationThreshold(horizontalVirtualizationThreshold),
    hoverDelay: getHoverDelay(hoverDelay),
    hoverEnabled: hoverEnabled ?? false,
    insertSpaces: insertSpaces ?? true,
    isAutoClosingBracketsEnabled: EditorPreferences.normalizeAutoClosingBracketsEnabled(autoClosingBracketsRaw),
    isAutoClosingQuotesEnabled: EditorPreferences.normalizeAutoClosingQuotesEnabled(autoClosingQuotesRaw),
    isAutoClosingTagsEnabled: await EditorPreferences.isAutoClosingTagsEnabled(),
    isQuickSuggestionsEnabled: EditorPreferences.normalizeQuickSuggestionsEnabled(quickSuggestionsRaw),
    letterSpacing: EditorPreferences.normalizeLetterSpacing(letterSpacingRaw),
    lineNumbers: EditorPreferences.normalizeLineNumbers(lineNumbersRaw),
    linkedEditingEnabled: linkedEditingEnabled !== false,
    mergeConflictActionsEnabled: EditorPreferences.normalizeMergeConflictActionsEnabled(mergeConflictActionsRaw),
    messageDelay: getMessageDelay(messageDelay),
    minimapEnabled: EditorPreferences.normalizeMinimapEnabled(minimapEnabledRaw),
    roundedSelection: roundedSelection === true,
    rowHeight: EditorPreferences.normalizeRowHeight(lineHeightRaw, fontSize),
    rtl: rtl === true,
    selectedTextOccurrenceMatching: getSelectedTextOccurrenceMatching(selectedTextOccurrenceMatchingRaw),
    syntaxHighlightingCacheEnabled: syntaxHighlightingCacheEnabled === true,
    tabSize: EditorPreferences.normalizeTabSize(tabSizeRaw),
    wordWrap: EditorPreferences.normalizeWordWrap(wordWrapRaw),
  }
}
