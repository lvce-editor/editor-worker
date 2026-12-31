import type { BracketMatchInfo } from '../BracketMatchInfo/BracketMatchInfo.ts'
import type { DetectedIndentation } from '../DetectIndentation/DetectIndentation.ts'
import type { DocumentHighlight, DocumentHighlightInfo } from '../DocumentHighlight/DocumentHighlight.ts'
import type { DocumentLink } from '../DocumentLink/DocumentLink.ts'
import type { DocumentSymbol } from '../DocumentSymbol/DocumentSymbol.ts'
import type { CodeLensRows } from '../EditorCodeLens/EditorCodeLens.ts'
import type { EditorGutterDecoration } from '../EditorGutterDecoration/EditorGutterDecoration.ts'
import type { EditorLifecycle } from '../EditorLifecycle/EditorLifecycle.ts'
import type { EditorLineDecoration } from '../EditorLineDecoration/EditorLineDecoration.ts'
import type { EditorTextDecoration } from '../EditorTextDecoration/EditorTextDecoration.ts'
import type { EndOfLine } from '../EndOfLine/EndOfLine.ts'
import type { LinkedEditingState } from '../LinkedEditing/LinkedEditing.ts'
import type { MergeConflict } from '../MergeConflict/MergeConflict.ts'
import type { VirtualDomNode } from '../VirtualDomNode/VirtualDomNode.ts'
import type { WrapBreaks } from '../WordWrap/WordWrap.ts'

export interface EditorState {
  readonly additionalFocus: number
  readonly applicationId?: string
  readonly assetDir: string
  readonly bracketMatchInfos: readonly BracketMatchInfo[]
  readonly breadcrumbFileIcon?: string
  readonly breadcrumbsEnabled?: boolean
  readonly breakPoints: readonly number[]
  readonly canCoalesceTyping?: boolean
  readonly charWidth: number
  readonly codeLensDelay?: number
  readonly codeLensEnabled?: boolean
  readonly codeLensRows?: CodeLensRows
  readonly columnWidth: number
  readonly combineWhitespaceTokens?: boolean
  readonly completionsOnType?: boolean
  readonly completionState: string
  readonly completionTriggerCharacters: readonly string[]
  readonly completionUid: number
  readonly completionWidgetDismissedOnBlur?: boolean
  readonly cursorInfos: readonly any[]
  readonly cursorUndoStack?: readonly Uint32Array[]
  readonly cursorWidth: number
  readonly debugEnabled: boolean
  readonly decorations: any // Text-level decorations (flat array) for CSS classes like Link, Type, etc.
  readonly deltaX: number
  readonly deltaY: number
  readonly detectedIndentation?: DetectedIndentation
  readonly diagnostics: readonly any[]
  readonly diagnosticsEnabled: boolean
  // TODO should be immutable
  differences: any[]
  readonly documentHighlightInfos?: readonly DocumentHighlightInfo[]
  readonly documentHighlights?: readonly DocumentHighlight[]
  readonly documentHighlightsEnabled?: boolean
  readonly documentLinks?: readonly DocumentLink[]
  readonly documentSymbols?: readonly DocumentSymbol[]
  readonly dragAndDropEnabled: boolean
  readonly editorFileCacheEnabled?: boolean
  readonly embeds: any
  readonly endOfLine: EndOfLine
  readonly endOfLineDecorations: readonly EditorLineDecoration[]
  readonly explicitLanguageId?: string
  readonly finalDeltaY: number
  readonly finalY: number
  // Number of rows of the first visible line that are scrolled out of view, when it wraps
  readonly firstVisiblePartIndex?: number
  readonly focus: number
  readonly focused: boolean
  readonly focusKey: number
  readonly foldingRanges: readonly { readonly end: number; readonly start: number }[]
  readonly fontFamily: string
  readonly fontSize: number
  readonly fontWeight: number
  readonly forceText?: boolean
  readonly formatActions?: 'pre-save' | 'post-save'
  readonly formatOnSave?: boolean
  readonly gutterDecorations: readonly EditorGutterDecoration[]
  readonly gutterWidth: number
  readonly handleOffset: number
  readonly handleOffsetX: number
  readonly hasListener: boolean
  readonly height: number
  readonly highlightActiveLineNumber: boolean
  readonly highlightedLine: number
  readonly horizontalVirtualizationThreshold?: number
  readonly horizontalVisibleRanges?: readonly {
    readonly end: number
    readonly rowIndex: number
    readonly segments?: readonly number[]
    readonly start: number
  }[]
  readonly hoverDelay?: number
  readonly hoverEnabled: boolean
  readonly id: number
  readonly incrementalEdits: readonly any[]
  readonly initial: boolean
  readonly insertSpaces: boolean
  readonly invalidStartIndex: number
  readonly isAutoClosingBracketsEnabled: boolean
  readonly isAutoClosingQuotesEnabled: boolean
  readonly isAutoClosingTagsEnabled: boolean
  readonly isMonospaceFont: boolean
  readonly isQuickSuggestionsEnabled: boolean
  readonly isSelecting: boolean
  readonly itemHeight: number
  readonly languageId: string
  readonly largeFile?: boolean
  readonly letterSpacing: number
  readonly lifecycle?: EditorLifecycle
  readonly lightBulbRowIndex: number
  readonly lineCache: readonly any[]
  readonly lineNumbers: boolean
  readonly lines: readonly string[]
  readonly linkedEditing?: LinkedEditingState | undefined
  readonly linkedEditingEnabled?: boolean
  readonly loadError?: string
  readonly longestLineWidth: number
  readonly maxLineY: number
  readonly mergeConflictActionsEnabled: boolean
  readonly mergeConflicts: readonly MergeConflict[]
  readonly messageDelay?: number
  readonly minimapEnabled: boolean
  readonly minimapLines: readonly (readonly (number | string)[])[]
  readonly minimapRevision: number
  readonly minimumSliderSize: number
  readonly minLineY: number
  readonly modified: boolean
  readonly numberOfLines: number
  readonly numberOfVisibleLines: number
  readonly outerHeight?: number
  readonly outerWidth: number
  readonly platform: number
  readonly postSaveFormat?: boolean
  readonly primarySelectionIndex: number
  readonly problemNavigationDiagnostic?: any
  readonly problemsHighlightedRow: number
  readonly redoStack: readonly any[]
  readonly roundedSelection: boolean
  readonly rowHeight: number
  readonly rtl?: boolean
  readonly savedSelections: readonly any[]
  readonly scrollBarHeight: number
  readonly scrollBarWidth: number
  readonly scrollBarY?: number
  readonly selectedTextOccurrenceMatching?: string
  readonly selectionAnchorPosition: { readonly rowIndex: number; readonly columnIndex: number }
  readonly selectionAutoMovePosition: { readonly x: number; readonly y: number }
  readonly selectionInfos: readonly any[]
  readonly selections: Uint32Array
  readonly syntaxHighlightingCacheEnabled?: boolean
  readonly tabSize: number
  readonly textDecorationDom?: readonly VirtualDomNode[]
  readonly textDecorations?: readonly EditorTextDecoration[]
  readonly textDragDropPosition: { readonly rowIndex: number; readonly columnIndex: number }
  readonly textDragId: number
  readonly textInfos: readonly any[]
  readonly tokenizerId: any
  readonly uid: number
  readonly undoStack: readonly any[]
  readonly uri: string
  readonly useFunctionalRendering?: boolean
  readonly validLines: readonly number[]
  readonly viewLineIndices: readonly number[]
  readonly visibleLineIndices: readonly number[]
  readonly visibleViewLineIndices: readonly number[]
  readonly visualDecorations?: any // Visual decorations (objects) for diagnostic squiggly underlines
  readonly widgetRevision: number
  readonly widgets: readonly any[]
  readonly width: number
  readonly wordWrap?: boolean
  readonly workspaceUri?: string
  readonly wrapBreaks?: WrapBreaks | undefined
  readonly x: number
  readonly y: number
}
