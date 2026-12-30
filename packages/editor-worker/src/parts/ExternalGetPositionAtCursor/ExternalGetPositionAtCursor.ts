import { WidgetId } from '@lvce-editor/constants'
import * as EditorSelection from '../Editor/EditorSelection.ts'
import * as ApplyEdit from '../EditorCommand/EditorCommandApplyEdit.ts'
import * as EditorCommandGetWordAt from '../EditorCommand/EditorCommandGetWordAt.ts'
import * as EditorPosition from '../EditorCommand/EditorCommandPosition.ts'
import * as EditorCommandQueue from '../EditorCommandQueue/EditorCommandQueue.ts'
import * as Editors from '../EditorStates/EditorStates.ts'
import * as GetEditor from '../GetEditor/GetEditor.ts'
import * as GetOffsetAtCursor from '../GetOffsetAtCursor/GetOffsetAtCursor.ts'
import * as GetPositionAtCursor from '../GetPositionAtCursor/GetPositionAtCursor.ts'
import { getEditorSourceActions } from '../GetSourceActions/GetSourceActions.ts'
import { getWidgetInvoke } from '../GetWidgetInvoke/GetWidgetInvoke.ts'
import * as GetWordAtOffset from '../GetWordAtOffset/GetWordAtOffset.ts'
import * as SetFocus from '../SetFocus/SetFocus.ts'
import * as UpdateDerivedState from '../UpdateDerivedState/UpdateDerivedState.ts'
import * as WhenExpression from '../WhenExpression/WhenExpression.ts'
import * as WidgetRevision from '../WidgetRevision/WidgetRevision.ts'
import * as WrapCommands from '../WrapCommands/WrapCommands.ts'

const applyEditCommand = WrapCommands.wrapCommand(ApplyEdit.applyEdit, false, false)

export const getPositionAtCursor = (editorUid: number): any => {
  const editor = GetEditor.getEditor(editorUid)
  return GetPositionAtCursor.getPositionAtCursor(editor)
}

export const getCompletionContext = (editorUid: number, includeLine = false): any => {
  const editor = GetEditor.getEditor(editorUid)
  const position = GetPositionAtCursor.getPositionAtCursor(editor)
  if (!includeLine) {
    return {
      ...position,
      wordBefore: EditorCommandGetWordAt.getWordBefore(editor, position.rowIndex, position.columnIndex),
    }
  }
  return {
    ...position,
    line: editor.lines[position.rowIndex] || '',
  }
}

// Returns the horizontal position of a text column. For monospace editors this is the same position
// the cursor uses (see GetPositionAtCursor), so the completion popup lines up with the cursor. The
// measured width is only used for proportional fonts, where the column width is not reliable.
export const getCursorXAtColumn = async (editorUid: number, rowIndex: number, columnIndex: number): Promise<number> => {
  const editor = GetEditor.getEditor(editorUid)
  if (editor.isMonospaceFont) {
    return EditorPosition.x(editor, rowIndex, columnIndex) + (editor.gutterWidth || 0)
  }
  return EditorPosition.getCursorX(editor, rowIndex, columnIndex)
}

export const getUri = (editorUid: number): string => {
  const editor = GetEditor.getEditor(editorUid)
  return editor.uri
}

export const getLanguageId = (editorUid: number): string => {
  const editor = GetEditor.getEditor(editorUid)
  return editor.languageId
}

export const getOffsetAtCursor = (editorUid: number): number => {
  const editor = GetEditor.getEditor(editorUid)
  return GetOffsetAtCursor.getOffsetAtCursor(editor)
}

export const getWordAt = (editorUid: number, rowIndex: number, columnIndex: number): string => {
  const editor = GetEditor.getEditor(editorUid)
  const { word } = EditorCommandGetWordAt.getWordAt(editor, rowIndex, columnIndex)
  return word
}

export const getWordAtOffset2 = (editorUid: number): string => {
  const editor = GetEditor.getEditor(editorUid)
  const word = GetWordAtOffset.getWordAtOffset(editor)
  return word
}

export const getWordBefore2 = (editorUid: number, rowIndex: number, columnIndex: number): string => {
  const editor = GetEditor.getEditor(editorUid)
  const word = EditorCommandGetWordAt.getWordBefore(editor, rowIndex, columnIndex)
  return word
}

export const getLines2 = (editorUid: number): readonly string[] => {
  const { lines } = GetEditor.getEditor(editorUid)
  return lines
}

export const getVisibleLineRange = (editorUid: number): readonly number[] => {
  const { maxLineY, minLineY } = GetEditor.getEditor(editorUid)
  return [minLineY, maxLineY]
}

export const getSelections2 = (editorUid: number): Uint32Array => {
  const { selections } = GetEditor.getEditor(editorUid)
  return selections
}

export const setSelections2 = async (editorUid: number, selections: Uint32Array, reveal = true): Promise<void> => {
  const requested = Editors.get(editorUid)
  if (!requested || requested.newState.lifecycle?.disposed) {
    return
  }
  const requestedLifecycle = requested.newState.lifecycle
  await EditorCommandQueue.enqueue(editorUid, async () => {
    const instance = Editors.get(editorUid)
    if (!instance || instance.newState.lifecycle?.disposed || instance.newState.lifecycle !== requestedLifecycle) {
      return
    }
    const editor = instance.newState
    const { lifecycle } = editor
    const newEditor = reveal ? EditorSelection.setSelections(editor, selections) : { ...editor, selections }
    const newEditorWithDerivedState = await UpdateDerivedState.updateDerivedState(editor, newEditor)
    const current = Editors.get(editorUid)
    if (!current || lifecycle?.disposed || current.newState.lifecycle !== lifecycle) {
      return
    }
    Editors.set(editorUid, current.oldState, newEditorWithDerivedState)
  })
}

export const closeWidget2 = async (editorUid: number, widgetId: number, widgetName: string, unsetAdditionalFocus: number) => {
  const editor = GetEditor.getEditor(editorUid)
  const widgetRevision = WidgetRevision.next(editorUid)
  const invoke = getWidgetInvoke(widgetId)
  const { widgets } = editor
  const index = widgets.findIndex((widget: any) => widget.id === widgetId)
  if (index === -1) {
    return
  }
  await invoke(`${widgetName}.dispose`)
  const newWidgets = [...widgets.slice(0, index), ...widgets.slice(index + 1)]
  const newEditor = {
    ...editor,
    additionalFocus: unsetAdditionalFocus ? 0 : editor.additionalFocus,
    decorations: widgetId === WidgetId.Rename ? editor.decorations.slice(0, -4) : editor.decorations,
    focused: true,
    widgetRevision,
    widgets: newWidgets,
  }
  const newEditorWithDerivedState = await UpdateDerivedState.updateDerivedState(editor, newEditor)
  Editors.set(editorUid, editor, newEditorWithDerivedState)
  await SetFocus.setFocus(WhenExpression.FocusEditorText)
  if (unsetAdditionalFocus) {
    await SetFocus.unsetAdditionalFocus(unsetAdditionalFocus)
  }
}

export const closeFind2 = async (editorUid: number) => {
  await closeWidget2(editorUid, WidgetId.Find, 'FindWidget', 0)
}

export const applyEdits2 = async (editorUid: number, edits: readonly any[], selectionChanges?: Uint32Array): Promise<void> => {
  await applyEditCommand(editorUid, edits, selectionChanges)
}

export const getSourceActions = async (editorUid: number): Promise<readonly any[]> => {
  const actions = await getEditorSourceActions(editorUid)
  return actions
}

export const getDiagnostics = async (editorUid: number): Promise<readonly any[]> => {
  const { diagnostics } = GetEditor.getEditor(editorUid)
  return diagnostics
}
