import type { QuickPickMenuEntry } from '../QuickPickMenuEntry/QuickPickMenuEntry.ts'
import * as EditorStrings from '../EditorStrings/EditorStrings.ts'

export const getQuickPickMenuEntries = (): readonly QuickPickMenuEntry[] => {
  return [
    {
      id: 'Editor.undo',
      label: EditorStrings.undo(),
    },
    {
      id: 'Editor.redo',
      label: EditorStrings.redo(),
    },
    {
      id: 'Editor.cursorUndo',
      label: EditorStrings.cursorUndo(),
    },
    {
      id: 'Editor.expandSelection',
      label: EditorStrings.editorExpandSelection(),
    },
    {
      id: 'Editor.shrinkSelection',
      label: EditorStrings.editorShrinkSelection(),
    },
    {
      id: 'Editor.fold',
      label: EditorStrings.fold(),
    },
    {
      id: 'Editor.unfold',
      label: EditorStrings.unfold(),
    },
    {
      id: 'Editor.foldAll',
      label: EditorStrings.foldAll(),
    },
    {
      id: 'Editor.unfoldAll',
      label: EditorStrings.unfoldAll(),
    },
    {
      id: 'Editor.deleteLine',
      label: EditorStrings.deleteLine(),
    },
    {
      id: 'Editor.incrementSelection',
      label: EditorStrings.editorIncrementSelection(),
    },
    {
      id: 'Editor.decrementSelection',
      label: EditorStrings.editorDecrementSelection(),
    },
    {
      id: 'Editor.format',
      label: EditorStrings.formatDocument(),
    },
    {
      id: 'Editor.organizeImports',
      label: EditorStrings.editorOrganizeImports(),
    },
    {
      id: 'Editor.showHover',
      label: EditorStrings.editorShowHover(),
    },
    {
      id: 'Editor.formatForced',
      label: EditorStrings.editorFormatDocumentForced(),
    },
    {
      id: 'Editor.selectNextOccurrence',
      label: EditorStrings.editorSelectNextOccurrence(),
    },
    {
      id: 'Editor.selectAllOccurrences',
      label: EditorStrings.editorSelectAllOccurrences(),
    },
    {
      id: 'Editor.goToDefinition',
      label: EditorStrings.editorGoToDefinition(),
    },
    {
      id: 'Editor.goToBracket',
      label: EditorStrings.goToBracket(),
    },
    {
      id: 'Editor.goToTypeDefinition',
      label: EditorStrings.editorGoToTypeDefinition(),
    },
    {
      id: 'Editor.selectInsideString',
      label: EditorStrings.editorSelectInsideString(),
    },
    {
      id: 'Editor.selectToBracket',
      label: EditorStrings.selectToBracket(),
    },
    {
      aliases: ['Indent More', 'DeIndent'],
      id: 'Editor.indent',
      label: EditorStrings.editorIndent(),
    },
    {
      aliases: ['Indent Less', 'DeIndent'],
      id: 'Editor.unindent',
      label: EditorStrings.editorUnindent(),
    },
    {
      aliases: ['Developer: Inspect Editor Tokens', 'Inspect Tokens', 'Inspect Syntax Highlighting'],
      id: 'Editor.inspectTokens',
      label: EditorStrings.editorInspectTokens(),
    },
    {
      id: 'Editor.sortLinesAscending',
      label: EditorStrings.editorSortLinesAscending(),
    },
    {
      id: 'Editor.toggleComment',
      label: EditorStrings.editorToggleComment(),
    },
    {
      id: 'Editor.selectUp',
      label: EditorStrings.editorSelectUp(),
    },
    {
      id: 'Editor.selectDown',
      label: EditorStrings.editorSelectDown(),
    },
    {
      id: 'Editor.toggleBlockComment',
      label: EditorStrings.toggleBlockComment(),
    },
    {
      id: 'Editor.toggleBreakpoint',
      label: EditorStrings.toggleBreakpoint(),
    },
    {
      id: 'Editor.openColorPicker',
      label: EditorStrings.editorOpenColorPicker(),
    },
    {
      id: 'Editor.closeColorPicker',
      label: EditorStrings.editorCloseColorPicker(),
    },
    {
      id: 'Editor.copyLineDown',
      label: EditorStrings.editorCopyLineDown(),
    },
    {
      id: 'Editor.copyLineUp',
      label: EditorStrings.editorCopyLineUp(),
    },
    {
      id: 'Editor.moveLineDown',
      label: EditorStrings.moveLineDown(),
    },
    {
      id: 'Editor.moveLineUp',
      label: EditorStrings.moveLineUp(),
    },
    {
      id: 'Editor.showSourceActions2',
      label: EditorStrings.sourceAction(),
    },
    {
      id: 'Editor.toggleMinimap',
      label: EditorStrings.viewToggleMinimap(),
    },
    {
      id: 'Editor.toggleBreadcrumbs',
      label: EditorStrings.viewToggleBreadcrumbs(),
    },
    {
      id: 'Editor.toggleCompletion',
      label: EditorStrings.editorToggleSuggestWidget(),
    },
    {
      id: 'Editor.toggleWordWrap',
      label: EditorStrings.viewToggleWordWrap(),
    },
  ]
}
