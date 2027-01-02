import { WidgetId } from '@lvce-editor/constants'
import * as ApplyTabCompletion from '../ApplyTabCompletion/ApplyTabCompletion.ts'
import * as CompletionWorker from '../CompletionWorker/CompletionWorker.ts'
import * as DeferredEditorState from '../DeferredEditorState/DeferredEditorState.ts'
import * as Editor from '../Editor/Editor.ts'
import * as EditorIndentMore from '../EditorCommand/EditorCommandIndentMore.ts'
import * as EditorType from '../EditorCommand/EditorCommandType.ts'
import * as EditorCompletionWidget from '../EditorCompletionWidget/EditorCompletionWidget.ts'
import * as EditorSelection from '../EditorSelection/EditorSelection.ts'
import * as Editors from '../EditorStates/EditorStates.ts'
import * as ErrorHandling from '../ErrorHandling/ErrorHandling.ts'
import { getIndentString } from '../GetIndentString/GetIndentString.ts'
import * as SnippetTabStops from '../SnippetTabStops/SnippetTabStops.ts'
import * as TabCompletion from '../TabCompletion/TabCompletion.ts'
import { registerStateCommand } from '../WrapCommands/WrapCommands.ts'
import { wrapCommand } from '../WrapRpcCommands/WrapRpcCommands.ts'

const insertTab = (editor: any) => {
  return EditorType.type(editor, getIndentString(editor))
}

export const handleTab = async (editor: any) => {
  if (editor.snippetTabStops) {
    // The default text of a tab stop is selected, so this has to happen before indenting the selection.
    const next = SnippetTabStops.getNext(editor)
    if (next) {
      return {
        ...Editor.scheduleSelections(editor, next.selections),
        snippetTabStops: next.snippetTabStops,
      }
    }
    editor = { ...editor, snippetTabStops: undefined }
  }
  if (!EditorSelection.isEverySelectionEmpty(editor.selections)) {
    return EditorIndentMore.indentMore(editor)
  }
  try {
    const result = await TabCompletion.getTabCompletion(editor)
    if (!result) {
      return insertTab(editor)
    }
    return ApplyTabCompletion.applyTabCompletion(editor, result)
  } catch (error) {
    await ErrorHandling.handleError(error, 'Failed to execute tab completion provider: ')
    return insertTab(editor)
  }
}

export const createHandleTabCommand = () => {
  const handleTabFallback = wrapCommand(handleTab)
  const command = async (uid: number): Promise<void> => {
    // Deferred completion rendering can keep the editor's existing keyboard context.
    const editor = Editors.get(uid)?.newState
    const widget = editor?.widgets.find((candidate) => candidate.id === WidgetId.Completion)
    if (widget) {
      const hasItems = await CompletionWorker.invoke('Completions.hasItems', widget.newState.uid)
      if (!DeferredEditorState.isCurrent(editor, Editors.get(uid)?.newState)) {
        return
      }
      if (hasItems) {
        // Selecting a completion calls back into the editor's edit queue.
        await EditorCompletionWidget.selectCurrent(uid)
        return
      }
    }
    await handleTabFallback(uid)
  }
  registerStateCommand(command)
  return command
}
