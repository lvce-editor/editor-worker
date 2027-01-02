import * as ApplyWidgetChanges from '../ApplyWidgetChanges/ApplyWidgetChanges.ts'
import * as Assert from '../Assert/Assert.ts'
import * as EditorFolding from '../EditorFolding/EditorFolding.ts'
import * as EditOrigin from '../EditOrigin/EditOrigin.ts'
import * as EditorScrolling from '../EditorScrolling/EditorScrolling.ts'
import * as EditorStates from '../EditorStates/EditorStates.ts'
import * as EditorText from '../EditorText/EditorText.ts'
import { emptyIncrementalEdits } from '../EmptyIncrementalEdits/EmptyIncrementalEdits.ts'
import * as GetIncrementalEdits from '../GetIncrementalEdits/GetIncrementalEdits.ts'
import * as LinkDetection from '../LinkDetection/LinkDetection.ts'
import * as LinkedEditing from '../LinkedEditing/LinkedEditing.ts'
import * as ListenerType from '../ListenerType/ListenerType.ts'
import * as NotifyListeners from '../NotifyListeners/NotifyListeners.ts'
import * as Resize from '../Resize/Resize.ts'
import * as SnippetTabStops from '../SnippetTabStops/SnippetTabStops.ts'
import * as SplitLines from '../SplitLines/SplitLines.ts'
import * as SyncIncremental from '../SyncIncremental/SyncIncremental.ts'
import * as TabModifiedStatusChange from '../TabModifiedStatusChange/TabModifiedStatusChange.ts'
import * as TextDocument from '../TextDocument/TextDocument.ts'
import * as TransformDiagnostics from '../TransformDiagnostics/TransformDiagnostics.ts'
import * as UpdateDiagnostics from '../UpdateDiagnostics/UpdateDiagnostics.ts'
import * as EditorSelection from './EditorSelection.ts'

// TODO
export const setDeltaYFixedValue = (editor: any, value: any) => {
  return EditorScrolling.setDeltaY(editor, value)
}

export const setDeltaY = (editor: any, value: any) => {
  return setDeltaYFixedValue(editor, editor.deltaY + value)
}

const isAutoClosingChange = (change: any) => {
  return change.origin === EditOrigin.EditorTypeWithAutoClosing
}

const applyAutoClosingRangesEdit = (editor: any, changes: any[]) => {
  const { autoClosingRanges = [] } = editor
  const newAutoClosingRanges: any[] = []
  const change = changes[0]
  const changeStartRowIndex = change.start.rowIndex
  const changeStartColumnIndex = change.start.columnIndex
  const changeEndRowIndex = change.end.rowIndex
  const changeEndColumnIndex = change.end.columnIndex
  for (let i = 0; i < autoClosingRanges.length; i += 4) {
    const autoStartRowIndex = autoClosingRanges[i]
    const autoStartColumnIndex = autoClosingRanges[i + 1]
    const autoEndRowIndex = autoClosingRanges[i + 2]
    const autoEndColumnIndex = autoClosingRanges[i + 3]
    if (
      (changeEndRowIndex === autoEndRowIndex && changeEndColumnIndex === autoEndColumnIndex) ||
      (changeStartRowIndex === autoStartRowIndex &&
        changeEndRowIndex === autoEndRowIndex &&
        changeStartColumnIndex >= autoStartColumnIndex &&
        changeEndColumnIndex <= autoEndColumnIndex)
    ) {
      const delta = change.inserted[0].length - change.deleted[0].length
      newAutoClosingRanges.push(autoStartRowIndex, autoStartColumnIndex, autoEndRowIndex, autoEndColumnIndex + delta)
    } else {
      // ignore
    }
  }
  if (isAutoClosingChange(change)) {
    newAutoClosingRanges.push(changeStartRowIndex, changeStartColumnIndex + 1, changeEndRowIndex, changeEndColumnIndex + 1)
  }
  return newAutoClosingRanges
}

const updateTransformedDiagnostics = async (editor: any, changes: readonly any[]) => {
  UpdateDiagnostics.transformCachedDiagnostics(editor.id ?? editor.uid, changes)
  const diagnostics = TransformDiagnostics.transformDiagnostics(editor.diagnostics ?? [], changes)
  // Keep provider links at their position until the debounced refresh replaces them.
  const editorWithLinks = editor.documentLinks?.length
    ? { ...editor, documentLinks: TransformDiagnostics.transformRanges(editor.documentLinks, changes) }
    : editor
  return UpdateDiagnostics.addDiagnostics(editorWithLinks, diagnostics)
}

export const scheduleSelections = (editor: any, selectionEdits: any) => {
  return {
    ...EditorSelection.setSelections(editor, selectionEdits),
    ...(editor.snippetTabStops && { snippetTabStops: undefined }),
  }
}

const getRenderedEditor = (editor: any) => {
  return EditorStates.get(editor.uid)?.oldState ?? editor
}

const updateLines = (editor: any, lines: readonly string[]) => {
  const newEditor = {
    ...editor,
    lines,
  }
  return 'foldingRanges' in editor ? EditorFolding.updateLayout(newEditor, []) : newEditor
}

/**
TODO make this synchronous maybe?
@param {any} editor
@param {any[]} changes
@param {Uint32Array|undefined} selectionChanges
@returns
*/
export const scheduleDocumentAndCursorsSelections = async (
  editor: any,
  changes: any,
  {
    options = {},
    selectionChanges = undefined,
  }: { readonly selectionChanges?: any; readonly options?: { notifyModifiedStatusChange?: boolean } } = {},
) => {
  Assert.object(editor)
  Assert.array(changes)
  if (changes.length === 0) {
    return editor
  }
  const originalChanges = changes
  const linkedEdit = editor.linkedEditing ? LinkedEditing.getLinkedEdit(editor, changes, selectionChanges) : undefined
  if (linkedEdit) {
    changes = [...linkedEdit.changes]
    selectionChanges = linkedEdit.selections
  }
  const newLines = TextDocument.applyEdits(editor, changes)
  const partialNewEditor = updateLines(editor, newLines)
  const partialNewEditorWithDiagnostics = await updateTransformedDiagnostics(partialNewEditor, changes)
  const newSelections = selectionChanges || EditorSelection.applyEdit(partialNewEditor, changes)
  const selectionHistory = {
    after: newSelections,
    before: editor.selections,
  }
  Object.defineProperty(changes, 'selectionHistory', {
    configurable: true,
    value: selectionHistory,
  })
  // TODO should separate rendering from business logic somehow
  // currently hard to test because need to mock editor height, top, left,
  // invalidStartIndex, lineCache, etc. just for testing editorType
  const invalidStartIndex = Math.min(editor.invalidStartIndex, changes[0].start.rowIndex)

  // TODO maybe put undostack into indexeddb so that there is no memory leak in app
  // then clear old undostack from indexeddb after 3 days
  // TODO should push to undostack after rendering
  const autoClosingRanges = applyAutoClosingRangesEdit(editor, originalChanges)
  const change = changes[0]
  const canCoalesceTyping = linkedEdit
    ? linkedEdit.canCoalesceTyping
    : changes.length === 1 &&
      change.origin === EditOrigin.EditorType &&
      change.deleted[0] === '' &&
      change.inserted[0].length > 0 &&
      change.inserted.length === 1 &&
      change.start.rowIndex === change.end.rowIndex &&
      change.start.columnIndex === change.end.columnIndex
  const previousGroup = editor.undoStack.at(-1)
  const previous = previousGroup?.[0]
  const mergedLinkedGroup =
    linkedEdit && canCoalesceTyping && editor.canCoalesceTyping ? LinkedEditing.mergeTypingGroups(previousGroup, changes) : undefined
  if (mergedLinkedGroup) {
    Object.defineProperty(mergedLinkedGroup, 'selectionHistory', {
      configurable: true,
      value: { after: newSelections, before: previousGroup.selectionHistory?.before ?? editor.selections },
    })
  }
  const shouldCoalesce =
    !linkedEdit &&
    editor.canCoalesceTyping &&
    canCoalesceTyping &&
    previousGroup?.length === 1 &&
    change.start.rowIndex === previous.start.rowIndex &&
    change.start.columnIndex === previous.start.columnIndex + previous.inserted[0].length
  const undoStack = mergedLinkedGroup
    ? [...editor.undoStack.slice(0, -1), mergedLinkedGroup]
    : shouldCoalesce
      ? [...editor.undoStack.slice(0, -1), [{ ...previous, inserted: [previous.inserted[0] + change.inserted[0]] }]]
      : [...editor.undoStack, changes]

  const newEditor = {
    ...partialNewEditorWithDiagnostics,
    autoClosingRanges,
    canCoalesceTyping,
    invalidStartIndex,
    lines: newLines,
    modified: true,
    redoStack: [],
    selections: newSelections,
    snippetTabStops: SnippetTabStops.updateAfterEdit(editor, changes, newLines),
    undoStack,
    ...(editor.linkedEditing && {
      linkedEditing: linkedEdit && { ...editor.linkedEditing, lines: newLines, ranges: linkedEdit.ranges },
    }),
  }
  // Update link decorations after text changes
  const linkDecorations = LinkDetection.detectAllLinksAsDecorations(newEditor)
  const newEditorWithDecorations = {
    ...newEditor,
    decorations: linkDecorations,
  }
  EditorStates.setText(editor, editor, newEditorWithDecorations, changes)

  // Notify main-area-worker about modified status change
  if (!editor.modified && options.notifyModifiedStatusChange !== false) {
    await TabModifiedStatusChange.notifyTabModifiedStatusChange(editor.uri, true, editor.applicationId)
  }

  // Notify registered listeners about editor changes
  try {
    await NotifyListeners.notifyListeners(ListenerType.EditorChange, 'handleEditorChanged', editor.uid, editor.uri, changes)
  } catch (error) {
    // Silently ignore notification errors to not interrupt the edit flow
    console.warn('Failed to notify editor change listeners:', error)
  }

  const incrementalEdits = await GetIncrementalEdits.getIncrementalEdits(editor, newEditorWithDecorations)

  const editorWithNewWidgets = await ApplyWidgetChanges.applyWidgetChanges(newEditorWithDecorations, originalChanges)
  const newEditor2 = {
    ...newEditorWithDecorations,
    ...editorWithNewWidgets,
    incrementalEdits,
  }
  if (incrementalEdits !== emptyIncrementalEdits) {
    return newEditor2
  }
  const syncIncremental = SyncIncremental.getEnabled()
  const { differences, horizontalVisibleRanges, textInfos } = await EditorText.getVisible(newEditor2, syncIncremental)
  return {
    ...newEditor2,
    differences,
    horizontalVisibleRanges,
    textInfos,
  }
}
// @ts-ignore
export const scheduleDocumentAndCursorsSelectionIsUndo = async (editor, changes, selectionChanges = undefined) => {
  Assert.object(editor)
  Assert.array(changes)
  if (changes.length === 0) {
    return editor
  }
  const newLines = TextDocument.applyEdits(editor, changes)
  const partialNewEditor = updateLines(editor, newLines)
  const partialNewEditorWithDiagnostics = await updateTransformedDiagnostics(partialNewEditor, changes)
  const newSelections = selectionChanges || EditorSelection.applyEdit(partialNewEditor, changes)
  const invalidStartIndex = Math.min(editor.invalidStartIndex, changes[0].start.rowIndex)
  const newEditor = {
    ...partialNewEditorWithDiagnostics,
    // undoStack: [...editor.undoStack.slice(0, -2)],
    invalidStartIndex,
    lines: newLines,
    selections: newSelections,
    snippetTabStops: undefined,
  }
  EditorStates.setText(getRenderedEditor(editor), editor, newEditor, changes)

  const incrementalEdits = await GetIncrementalEdits.getIncrementalEdits(editor, newEditor)

  // TODO change event should be emitted after rendering
  const finalEditor = {
    ...newEditor,
    incrementalEdits,
  }

  if (incrementalEdits !== emptyIncrementalEdits) {
    return finalEditor
  }
  const syncIncremental = SyncIncremental.getEnabled()
  const { differences, horizontalVisibleRanges, textInfos } = await EditorText.getVisible(finalEditor, syncIncremental)
  return {
    ...finalEditor,
    differences,
    horizontalVisibleRanges,
    textInfos,
  }
}

// @ts-ignore
export const scheduleDocument = async (editor, changes) => {
  const newLines = TextDocument.applyEdits(editor, changes)
  const partialNewEditor = updateLines(editor, newLines)
  const partialNewEditorWithDiagnostics = await updateTransformedDiagnostics(partialNewEditor, changes)
  const invalidStartIndex = changes[0].start.rowIndex
  // if (editor.undoStack) {
  //   editor.undoStack.push(changes)
  // }
  // const cursorInfos = EditorCursor.getVisible(editor)
  // const selectionInfos = EditorSelection.getVisible(editor)
  // const textInfos = EditorText.getVisible(editor)
  // TODO scrollbar calculation duplicate code
  // const scrollBarY =
  //   (editor.deltaY / editor.finalDeltaY) *
  //   (editor.height - editor.scrollBarHeight)
  // const scrollBarHeight = editor.scrollBarHeight

  const newEditor = {
    ...partialNewEditorWithDiagnostics,
    invalidStartIndex,
    redoStack: [],
    undoStack: [...editor.undoStack, changes],
  }
  EditorStates.setText(getRenderedEditor(editor), editor, newEditor, changes)

  const incrementalEdits = await GetIncrementalEdits.getIncrementalEdits(editor, newEditor)

  // TODO change event should be emitted after rendering
  const finalEditor = {
    ...newEditor,
    incrementalEdits,
  }

  if (incrementalEdits !== emptyIncrementalEdits) {
    return finalEditor
  }
  const syncIncremental = SyncIncremental.getEnabled()
  const { differences, horizontalVisibleRanges, textInfos } = await EditorText.getVisible(finalEditor, syncIncremental)
  return {
    ...finalEditor,
    differences,
    horizontalVisibleRanges,
    textInfos,
  }
  // RendererProcess.send([
  //   /* Viewlet.invoke */ 'Viewlet.send',
  //   /* id */ 'EditorText',
  //   /* method */ 'renderTextAndCursorsAndSelections',
  //   /* deltaY */ scrollBarY,
  //   /* scrollBarHeight */ scrollBarHeight,
  //   /* textInfos */ textInfos,
  //   /* cursorInfos */ cursorInfos,
  //   /* selectionInfos */ selectionInfos,
  // ])
}

export const hasSelection = (editor: any) => {
  // TODO editor.selections should always be defined
  return editor.selections && editor.selections.length > 0
}

export const setBounds = (editor: any, x: number, y: number, width: number, height: number, columnWidth: number) => {
  return Resize.resize(editor, { height, width, x, y }, columnWidth)
}

export const setText = (editor: any, text: string) => {
  const lines = SplitLines.splitLines(text)
  return EditorFolding.updateLayout(
    {
      ...editor,
      lines,
    },
    [],
  )
}
