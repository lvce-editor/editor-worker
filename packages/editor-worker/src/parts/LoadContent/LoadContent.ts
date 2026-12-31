import { WhenExpression } from '@lvce-editor/constants'
import type { EditorState } from '../State/State.ts'
import * as ApplicationRpc from '../ApplicationRpc/ApplicationRpc.ts'
import * as DetectIndentation from '../DetectIndentation/DetectIndentation.ts'
import * as Editor from '../Editor/Editor.ts'
import * as EditorStates from '../EditorStates/EditorStates.ts'
import * as EditorText from '../EditorText/EditorText.ts'
import { getBreadcrumbFileIcon } from '../GetBreadcrumbFileIcon/GetBreadcrumbFileIcon.ts'
import { getDocumentSymbols } from '../GetDocumentSymbols/GetDocumentSymbols.ts'
import { getEditorPreferences } from '../GetEditorPreferences/GetEditorPreferences.ts'
import { getEndOfLine } from '../GetEndOfLine/GetEndOfLine.ts'
import { getLanguageId } from '../GetLanguageId/GetLanguageId.ts'
import { getLanguages } from '../GetLanguages/GetLanguages.ts'
import { getLargeFilePreferences } from '../LargeFilePreferences/LargeFilePreferences.ts'
import * as LinkDetection from '../LinkDetection/LinkDetection.ts'
import * as MeasureCharacterWidth from '../MeasureCharacterWidth/MeasureCharacterWidth.ts'
import { normalizeLineEndings } from '../NormalizeLineEndings/NormalizeLineEndings.ts'
import * as Preferences from '../Preferences/Preferences.ts'
import * as SyncIncremental from '../SyncIncremental/SyncIncremental.ts'
import * as TextDocument from '../TextDocument/TextDocument.ts'
import * as Tokenizer from '../Tokenizer/Tokenizer.ts'
import * as TokenizerMap from '../TokenizerMap/TokenizerMap.ts'
import * as TokenizerState from '../TokenizerState/TokenizerState.ts'
import { updateHorizontalLayout } from '../UpdateHorizontalLayout/UpdateHorizontalLayout.ts'
import { updateWrapLayout } from '../UpdateWrapLayout/UpdateWrapLayout.ts'

const largeFileContentLength = 10 * 1024 * 1024
const editorFileCacheMaxBytes = 10 * 1024 * 1024
const pendingFileReads = new Map<string | undefined, Map<string, Promise<string>>>()

const getFileStatFingerprint = (stat: any): string => {
  if (!stat || typeof stat !== 'object' || !Number.isFinite(stat.size)) {
    return ''
  }
  const modifiedTime = stat.mtimeMs ?? stat.mtime
  if (typeof modifiedTime !== 'number' && typeof modifiedTime !== 'string') {
    return ''
  }
  const fingerprint: Array<number | string | undefined> = [stat.type, stat.size, modifiedTime]
  const changedTime = stat.ctimeMs ?? stat.ctime
  if (typeof changedTime === 'number' || typeof changedTime === 'string') {
    fingerprint.push(changedTime)
  }
  if (typeof stat.etag === 'string') {
    fingerprint.push(stat.etag)
  }
  return JSON.stringify(fingerprint)
}

const isExcludedFromFileCache = (uri: string): boolean => {
  const path = uri.split(/[?#]/, 1)[0]
  const fileName = path.slice(path.lastIndexOf('/') + 1)
  return fileName === '.env' || fileName.startsWith('.env.')
}

const removeCachedEditorFile = (applicationId: string | undefined, uri: string): void => {
  void ApplicationRpc.invoke(undefined, 'CacheStorage.removeEditorFileCache', applicationId || '', uri).catch(() => {})
}

const readFileWithCache = async (
  applicationId: string | undefined,
  uri: string,
  forceReload: boolean,
  useCache: boolean,
  forceText: boolean,
): Promise<string> => {
  if (!useCache) {
    return ApplicationRpc.readFile(applicationId, uri, forceText ? 'binary' : undefined)
  }
  if (forceText) {
    return ApplicationRpc.readFile(applicationId, uri, 'binary')
  }
  if (forceReload) {
    removeCachedEditorFile(applicationId, uri)
    return ApplicationRpc.readFile(applicationId, uri)
  }
  if (isExcludedFromFileCache(uri)) {
    removeCachedEditorFile(applicationId, uri)
    return ApplicationRpc.readFile(applicationId, uri)
  }
  let fingerprint = ''
  try {
    const stat = await ApplicationRpc.invoke(applicationId, 'FileSystem.statWithMetadata', uri)
    if (stat?.size <= editorFileCacheMaxBytes) {
      fingerprint = getFileStatFingerprint(stat)
    }
  } catch {
    // Filesystems without stat metadata continue to use normal reads.
  }
  if (!fingerprint) {
    removeCachedEditorFile(applicationId, uri)
  }
  if (fingerprint) {
    try {
      const cached = await ApplicationRpc.invoke(undefined, 'CacheStorage.getEditorFileCache', applicationId || '', uri, fingerprint)
      if (typeof cached === 'string') {
        return cached
      }
    } catch {
      // Cache Storage failures must not prevent opening a file.
    }
  }
  const content = await ApplicationRpc.readFile(applicationId, uri)
  if (fingerprint && new TextEncoder().encode(content).byteLength <= editorFileCacheMaxBytes) {
    void ApplicationRpc.invoke(undefined, 'CacheStorage.setEditorFileCache', applicationId || '', uri, fingerprint, content).catch(() => {})
  }
  return content
}

const readFile = (applicationId: string | undefined, uri: string, forceReload: boolean, useCache: boolean, forceText: boolean): Promise<string> => {
  if (forceText) {
    return readFileWithCache(applicationId, uri, forceReload, useCache, forceText)
  }
  if (forceReload) {
    return readFileWithCache(applicationId, uri, forceReload, useCache, forceText)
  }
  let applicationReads = pendingFileReads.get(applicationId)
  if (!applicationReads) {
    applicationReads = new Map()
    pendingFileReads.set(applicationId, applicationReads)
  }
  const pendingRead = applicationReads.get(uri)
  if (pendingRead) {
    return pendingRead
  }
  let fileRead: Promise<string>
  const removePendingRead = () => {
    if (applicationReads?.get(uri) !== fileRead) {
      return
    }
    applicationReads.delete(uri)
    if (applicationReads.size === 0) {
      pendingFileReads.delete(applicationId)
    }
  }
  fileRead = (async () => {
    try {
      return await readFileWithCache(applicationId, uri, forceReload, useCache, forceText)
    } finally {
      removePendingRead()
    }
  })()
  applicationReads.set(uri, fileRead)
  return fileRead
}

const getWorkspaceUri = async (applicationId?: string): Promise<string> => {
  try {
    return await ApplicationRpc.invoke(applicationId, 'Workspace.getPath')
  } catch {
    return ''
  }
}

const getTokenizePath = (languages: readonly any[], languageId: string): string => {
  for (const language of languages) {
    if (language?.id === languageId && language.tokenize) {
      return language.tokenize
    }
  }
  return ''
}

const getErrorMessage = (error: unknown): string => {
  if (error instanceof Error) {
    return error.message
  }
  return String(error)
}

const getSavedHistory = (
  savedState: unknown,
  content: string,
): { readonly redoStack: readonly any[]; readonly undoStack: readonly any[] } | undefined => {
  if (!savedState || typeof savedState !== 'object') {
    return undefined
  }
  const { lines, redoStack, undoStack } = savedState as Record<string, unknown>
  if (
    !Array.isArray(lines) ||
    lines.some((line) => typeof line !== 'string') ||
    lines.join('\n') !== content ||
    !Array.isArray(redoStack) ||
    !Array.isArray(undoStack)
  ) {
    return undefined
  }
  return { redoStack, undoStack }
}

const getSavedLanguageId = (savedState: unknown, languages: readonly any[]): string | undefined => {
  if (!savedState || typeof savedState !== 'object') {
    return undefined
  }
  const { explicitLanguageId } = savedState as Record<string, unknown>
  if (typeof explicitLanguageId !== 'string' || !explicitLanguageId || languages.every((language) => language?.id !== explicitLanguageId)) {
    return undefined
  }
  return explicitLanguageId
}

export const loadContent = async (state: EditorState, savedState: unknown, largeFile = false, focus = true, forceReload = false) => {
  const { assetDir, height, id, platform, uri, width, x, y } = state
  const {
    breadcrumbsEnabled,
    codeLensDelay,
    codeLensEnabled,
    combineWhitespaceTokens,
    completionTriggerCharacters,
    detectIndentation,
    diagnosticsEnabled,
    disableMonospaceOptimizations,
    documentHighlightsEnabled,
    dragAndDropEnabled,
    fontFamily,
    fontSize,
    fontWeight,
    formatActions,
    formatOnSave,
    highlightActiveLineNumber,
    horizontalVirtualizationThreshold,
    hoverDelay,
    hoverEnabled,
    insertSpaces,
    isAutoClosingBracketsEnabled,
    isAutoClosingQuotesEnabled,
    isAutoClosingTagsEnabled,
    isQuickSuggestionsEnabled,
    letterSpacing,
    lineNumbers,
    linkedEditingEnabled,
    mergeConflictActionsEnabled,
    minimapEnabled,
    roundedSelection,
    rowHeight,
    rtl,
    selectedTextOccurrenceMatching,
    syntaxHighlightingCacheEnabled,
    tabSize,
    wordWrap,
  } = await getEditorPreferences(state.applicationId)
  const isMonospaceFont = !disableMonospaceOptimizations && (fontFamily === 'Fira Code' || fontFamily === "'Fira Code'")
  // TODO support overwriting language id by setting it explicitly or via settings
  const charWidth = await MeasureCharacterWidth.measureCharacterWidth(fontWeight, fontSize, fontFamily, letterSpacing)
  const languages = await getLanguages(platform, assetDir, state.applicationId)
  TokenizerState.setTokenizePaths(languages)
  const explicitLanguageId = getSavedLanguageId(savedState, languages)
  const computedLanguageId = explicitLanguageId || getLanguageId(uri, languages)
  const newEditor0: EditorState = {
    ...state,
    breadcrumbsEnabled,
    charWidth,
    codeLensDelay,
    codeLensEnabled,
    combineWhitespaceTokens,
    completionTriggerCharacters,
    diagnosticsEnabled,
    documentHighlightsEnabled,
    dragAndDropEnabled,
    ...(explicitLanguageId && { explicitLanguageId }),
    fontFamily,
    fontSize,
    fontWeight,
    formatActions: formatActions === 'pre-save' ? 'pre-save' : 'post-save',
    formatOnSave,
    highlightActiveLineNumber,
    horizontalVirtualizationThreshold,
    hoverDelay,
    hoverEnabled,
    insertSpaces,
    isAutoClosingBracketsEnabled,
    isAutoClosingQuotesEnabled,
    isAutoClosingTagsEnabled,
    isMonospaceFont,
    isQuickSuggestionsEnabled,
    languageId: computedLanguageId,
    letterSpacing,
    lineNumbers,
    linkedEditingEnabled,
    loadError: '',
    mergeConflictActionsEnabled,
    minimapEnabled,
    roundedSelection,
    rowHeight,
    rtl,
    selectedTextOccurrenceMatching,
    syntaxHighlightingCacheEnabled,
    tabSize,
    tokenizerId: state.tokenizerId,
    wordWrap,
  }
  const snapshot = savedState as { hotReload?: boolean; lines?: readonly string[]; modified?: boolean; endOfLine?: string } | undefined
  const hotReload = snapshot?.hotReload === true && Array.isArray(snapshot.lines) && snapshot.lines.every((line) => typeof line === 'string')
  let existingEditor: EditorState | undefined
  if (!forceReload) {
    for (const key of EditorStates.getKeys()) {
      const editor = EditorStates.get(Number(key))?.newState
      if (editor && editor.id !== id && !editor.initial && editor.uri === uri && editor.applicationId === state.applicationId) {
        existingEditor = editor
        break
      }
    }
  }
  let content = existingEditor ? TextDocument.getText(existingEditor) : ''
  let endOfLine = existingEditor?.endOfLine || 'lf'
  try {
    if (!existingEditor && hotReload) {
      content = snapshot.lines!.join('\n')
      endOfLine = snapshot.endOfLine === 'crlf' ? 'crlf' : 'lf'
    } else if (!existingEditor) {
      content = await readFile(state.applicationId, uri, forceReload, state.editorFileCacheEnabled === true, state.forceText === true)
      endOfLine = getEndOfLine(content)
      content = normalizeLineEndings(content)
    }
  } catch (error) {
    const newEditor1 = Editor.setBounds(newEditor0, x, y, width, height, 9)
    return {
      ...newEditor1,
      differences: [],
      focus: WhenExpression.FocusEditorText,
      focused: focus,
      initial: false,
      loadError: getErrorMessage(error),
      textInfos: [],
    }
  }

  if (state.lifecycle?.disposed) {
    return state
  }

  const savedLargeFile = !!savedState && typeof savedState === 'object' && (savedState as Record<string, unknown>).largeFile === true
  largeFile ||= state.largeFile === true || existingEditor?.largeFile === true || savedLargeFile || content.length > largeFileContentLength
  // Detection runs once per load. Later preference changes and manual choices keep the detected values through state.detectedIndentation.
  const detectedIndentation = detectIndentation ? DetectIndentation.detectIndentation(content.split('\n', 10_000)) : state.detectedIndentation
  const effectiveEditor = {
    ...DetectIndentation.applyDetectedIndentation(newEditor0, detectedIndentation),
    largeFile,
    ...(largeFile && getLargeFilePreferences()),
    ...(detectedIndentation && { detectedIndentation }),
  }
  if (!largeFile) {
    const tokenizePath = getTokenizePath(languages, computedLanguageId)
    await Tokenizer.loadTokenizer(computedLanguageId, tokenizePath)
    const tokenizer = Tokenizer.getTokenizer(computedLanguageId)
    const newTokenizerId = TokenizerMap.register(tokenizer)
    effectiveEditor.tokenizerId = newTokenizerId
  }

  const savedHistory = existingEditor ? undefined : getSavedHistory(savedState, content)

  // TODO avoid creating intermediate editors here
  const newEditor1 = Editor.setBounds({ ...effectiveEditor, endOfLine }, x, y, width, height, 9)
  const newEditor2 = Editor.setText(newEditor1, content)
  const newEditor3 = updateWrapLayout(await updateHorizontalLayout(newEditor2))
  const savedDeltaY = (savedState as { deltaY?: unknown } | undefined)?.deltaY
  const newEditor3WithScroll =
    typeof savedDeltaY === 'number' && Number.isFinite(savedDeltaY) && savedDeltaY >= 0
      ? await Editor.setDeltaYFixedValue(newEditor3, savedDeltaY)
      : newEditor3

  // Detect links and initialize decorations
  // Provider links of previously loaded content are stale; they are requested again after loading.
  const editorWithoutDocumentLinks = newEditor3WithScroll.documentLinks ? { ...newEditor3WithScroll, documentLinks: [] } : newEditor3WithScroll
  const linkDecorations = LinkDetection.detectAllLinksAsDecorations(editorWithoutDocumentLinks)
  const newEditor3WithLinks = {
    ...editorWithoutDocumentLinks,
    decorations: linkDecorations,
  }

  let documentSymbols = state.documentSymbols || []
  let workspaceUri = state.workspaceUri || ''
  let breadcrumbFileIcon = state.breadcrumbFileIcon || ''
  if (effectiveEditor.breadcrumbsEnabled) {
    breadcrumbFileIcon = await getBreadcrumbFileIcon(uri, state.applicationId)
    ;[documentSymbols, workspaceUri] = await Promise.all([getDocumentSymbols(newEditor3WithLinks), getWorkspaceUri(state.applicationId)])
  }
  const newEditor3WithBreadcrumbs = {
    ...newEditor3WithLinks,
    breadcrumbFileIcon,
    documentSymbols,
    workspaceUri,
  }

  const syncIncremental = SyncIncremental.getEnabled()
  const { differences, horizontalVisibleRanges, textInfos } = await EditorText.getVisible(newEditor3WithBreadcrumbs, syncIncremental)
  const newEditor4 = {
    ...newEditor3WithBreadcrumbs,
    differences,
    focus: WhenExpression.FocusEditorText,
    focused: focus,
    horizontalVisibleRanges,
    textInfos,
  }

  const completionsOnTypeRaw =
    state.applicationId === undefined
      ? await Preferences.get('editor.completionsOnType')
      : await Preferences.get('editor.completionsOnType', state.applicationId)
  const completionsOnType = Boolean(completionsOnTypeRaw)
  const newEditor5: EditorState = {
    ...newEditor4,
    completionsOnType: !largeFile && completionsOnType,
    initial: false,
    modified: existingEditor?.modified || (hotReload && snapshot.modified === true),
    redoStack: existingEditor?.redoStack || savedHistory?.redoStack || [],
    undoStack: existingEditor?.undoStack || savedHistory?.undoStack || [],
  }
  return newEditor5
}
