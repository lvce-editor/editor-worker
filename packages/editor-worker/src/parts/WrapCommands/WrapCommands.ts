import { WhenExpression } from '@lvce-editor/constants'
import { RendererWorker } from '@lvce-editor/rpc-registry'
import type { EditorState } from '../State/State.ts'
import * as AutoSave from '../AutoSave/AutoSave.ts'
import * as DeferredEditorState from '../DeferredEditorState/DeferredEditorState.ts'
import * as EditorCodeLens from '../EditorCodeLens/EditorCodeLens.ts'
import * as ApplyDocumentEdits from '../EditorCommand/EditorCommandApplyDocumentEdits.ts'
import * as EditorCommandFormat from '../EditorCommand/EditorCommandFormat.ts'
import * as EditorCommandSave from '../EditorCommand/EditorCommandSave.ts'
import { isUntitledFile } from '../EditorCommand/EditorCommandSave/isUntitledFile.ts'
import * as EditorCommandQueue from '../EditorCommandQueue/EditorCommandQueue.ts'
import { editorDiagnosticEffect } from '../EditorDiagnosticEffect/EditorDiagnosticEffect.ts'
import * as EditorDocumentHighlights from '../EditorDocumentHighlights/EditorDocumentHighlights.ts'
import * as EditorDocumentLinks from '../EditorDocumentLinks/EditorDocumentLinks.ts'
import * as EditorLightBulb from '../EditorLightBulb/EditorLightBulb.ts'
import * as Editors from '../EditorStates/EditorStates.ts'
import { emptyIncrementalEdits } from '../EmptyIncrementalEdits/EmptyIncrementalEdits.ts'
import * as LinkedEditingRequest from '../LinkedEditing/LinkedEditingRequest.ts'
import { notifyEditorStatusChange } from '../NotifyEditorStatusChange/NotifyEditorStatusChange.ts'
import * as Preferences from '../Preferences/Preferences.ts'
import * as RenameWorker from '../RenameWorker/RenameWorker.ts'
import * as ScheduleGutterDecorations from '../ScheduleGutterDecorations/ScheduleGutterDecorations.ts'
import * as TabModifiedStatusChange from '../TabModifiedStatusChange/TabModifiedStatusChange.ts'
import * as TextDocument from '../TextDocument/TextDocument.ts'
import { trackStateCommands } from '../TrackStateCommands/TrackStateCommands.ts'
import * as UpdateDerivedState from '../UpdateDerivedState/UpdateDerivedState.ts'

const stateCommands = trackStateCommands ? new WeakSet<(...args: any[]) => any>() : undefined

export const registerStateCommand = (command: (...args: any[]) => any): void => {
  stateCommands?.add(command)
}

export const isStateCommand = (command: (...args: any[]) => any): boolean => stateCommands?.has(command) ?? false

const cursorUndoLimit = 100

export const formatAfterSave = async (uid: number, snapshot: EditorState): Promise<void> => {
  const originalText = TextDocument.getText(snapshot)
  const edits = await EditorCommandFormat.getFormattingEdits(snapshot)
  if (!edits?.length) {
    return
  }
  const applyFormatting = wrapCommand(async (editor: EditorState) => {
    const staleReason = snapshot.lifecycle
      ? editor.lifecycle === snapshot.lifecycle
        ? editor.uri === snapshot.uri
          ? editor.applicationId === snapshot.applicationId
            ? TextDocument.getText(editor) === originalText
              ? ''
              : `text:${originalText.length}:${TextDocument.getText(editor).length}`
            : 'application'
          : 'uri'
        : 'lifecycle'
      : 'missing-snapshot-lifecycle'
    if (staleReason) {
      return editor
    }
    const formattedEditor = await ApplyDocumentEdits.applyDocumentEdits(editor, edits, { notifyModifiedStatusChange: false })
    if (formattedEditor === editor || TextDocument.getText(formattedEditor) === originalText) {
      return editor
    }
    const savedEditor = await EditorCommandSave.save(formattedEditor, true)
    if (savedEditor === formattedEditor) {
      await TabModifiedStatusChange.notifyTabModifiedStatusChange(editor.uri, true, editor.applicationId)
    }
    return savedEditor
  })
  await applyFormatting(uid)
}

const selectionsEqual = (left: Uint32Array, right: Uint32Array): boolean => {
  if (left === right) {
    return true
  }
  if (left.length !== right.length) {
    return false
  }
  for (let i = 0; i < left.length; i++) {
    if (left[i] !== right[i]) {
      return false
    }
  }
  return true
}

const saveAfterDelay = async (uid: number, token: number): Promise<void> => {
  if (!Editors.get(uid)) {
    AutoSave.consume(uid, token)
    return
  }
  let didSave = false
  const save = wrapCommand(async (editor: EditorState) => {
    if (!AutoSave.isLatest(uid, token)) {
      return editor
    }
    AutoSave.consume(uid, token)
    const autoSave = await Preferences.get('files.autoSave')
    if (autoSave !== 'afterDelay') {
      return editor
    }
    const savedEditor = await EditorCommandSave.save(editor)
    didSave = savedEditor !== editor
    return savedEditor
  })
  await save(uid)
  if (didSave) {
    await RendererWorker.invoke('Editor.renderPending', uid)
  }
}

// TODO wrap commands globally, not per editor
// TODO only store editor state in editor worker, not in renderer worker also

export const wrapCommand = (fn: any, preservesTypingCoalescing = false, returnState = true) => {
  const command = async (uid: number, ...args: any[]) => {
    return EditorCommandQueue.enqueue(uid, async () => {
      const oldInstance = Editors.get(uid)
      if (!oldInstance) {
        return undefined
      }
      const state = oldInstance.newState
      const { cursorUndoStack, endOfLine, initial, insertSpaces, isSelecting, lifecycle, lines, modified, redoStack, selections, undoStack, uri } =
        state
      const commandResult = await fn(state, ...args)
      // A command with no update must leave the current editor state intact.
      if (commandResult === undefined) {
        return returnState ? state : undefined
      }
      const shouldFormatAfterSave = commandResult?.postSaveFormat === true
      let newEditor = !preservesTypingCoalescing && commandResult.canCoalesceTyping ? { ...commandResult, canCoalesceTyping: false } : commandResult
      if (shouldFormatAfterSave) {
        const { postSaveFormat: _postSaveFormat, ...stateWithoutPostSaveFormat } = newEditor
        newEditor = stateWithoutPostSaveFormat
      }
      if (lines !== newEditor.lines && newEditor.cursorUndoStack?.length) {
        newEditor = { ...newEditor, cursorUndoStack: [] }
      } else if (
        !isSelecting &&
        selections &&
        newEditor.selections &&
        newEditor.cursorUndoStack === cursorUndoStack &&
        (!selectionsEqual(selections, newEditor.selections) || newEditor.isSelecting)
      ) {
        const previousCursorUndoStack = cursorUndoStack || []
        newEditor = {
          ...newEditor,
          cursorUndoStack: [...previousCursorUndoStack.slice(1 - cursorUndoLimit), new Uint32Array(selections)],
        }
      }
      if (state === newEditor || !Editors.get(uid) || lifecycle?.disposed || Editors.get(uid).newState.lifecycle !== lifecycle) {
        return returnState ? newEditor : undefined
      }
      const deferGutterDecorations = !initial && uri === newEditor.uri && lines !== newEditor.lines && Boolean(newEditor.lifecycle)
      const newEditorWithDerivedState = await UpdateDerivedState.updateDerivedState(state, newEditor, deferGutterDecorations)
      if (!Editors.get(uid) || lifecycle?.disposed || Editors.get(uid).newState.lifecycle !== lifecycle) {
        return returnState ? newEditorWithDerivedState : undefined
      }
      // Another command can commit before the renderer consumes this edit.
      // Keep its last rendered baseline, including renders completed while we awaited derived state.
      const renderedState = Editors.get(uid)?.oldState ?? oldInstance.oldState
      Editors.set(uid, renderedState, newEditorWithDerivedState)
      await RenameWorker.dispose()
      if (editorDiagnosticEffect.isActive(state, newEditorWithDerivedState)) {
        editorDiagnosticEffect.schedule(state, newEditorWithDerivedState)
      }
      EditorCodeLens.requestIfChanged(state, newEditorWithDerivedState)
      EditorDocumentLinks.requestIfChanged(state, newEditorWithDerivedState)
      EditorDocumentHighlights.scheduleIfChanged(state, newEditorWithDerivedState)
      EditorLightBulb.scheduleIfChanged(state, newEditorWithDerivedState)
      LinkedEditingRequest.requestIfChanged(state, newEditorWithDerivedState)
      const finalEditor = newEditorWithDerivedState
      if (deferGutterDecorations) {
        ScheduleGutterDecorations.schedule(finalEditor)
      }
      // Status delivery serializes/coalesces its own snapshots. Its renderer
      // acknowledgement must not delay the next edit or the selection render.
      void notifyEditorStatusChange(state, finalEditor).catch((error) => {
        console.warn('Failed to notify editor status:', error)
      })
      if (
        !initial &&
        uri === finalEditor.uri &&
        (endOfLine !== finalEditor.endOfLine ||
          insertSpaces !== finalEditor.insertSpaces ||
          lines !== finalEditor.lines ||
          modified !== finalEditor.modified ||
          redoStack !== finalEditor.redoStack ||
          undoStack !== finalEditor.undoStack)
      ) {
        for (const key of Editors.getKeys()) {
          const otherUid = Number(key)
          const instance = Editors.get(otherUid)
          const editor = instance?.newState
          if (
            otherUid === uid ||
            !instance ||
            !editor ||
            editor.initial ||
            editor.uri !== finalEditor.uri ||
            editor.applicationId !== finalEditor.applicationId
          ) {
            continue
          }
          const synchronizedEditor = await UpdateDerivedState.updateDerivedState(
            editor,
            {
              ...editor,
              // The last undo group belongs to the other editor. Typing here must not be added to it.
              canCoalesceTyping: false,
              decorations: finalEditor.decorations,
              diagnostics: finalEditor.diagnostics,
              documentLinks: finalEditor.documentLinks ?? [],
              endOfLine: finalEditor.endOfLine,
              incrementalEdits: emptyIncrementalEdits,
              insertSpaces: finalEditor.insertSpaces,
              invalidStartIndex: Math.min(editor.invalidStartIndex, finalEditor.invalidStartIndex),
              lines: finalEditor.lines,
              modified: finalEditor.modified,
              redoStack: finalEditor.redoStack,
              undoStack: finalEditor.undoStack,
              visualDecorations: finalEditor.visualDecorations,
            },
            deferGutterDecorations,
          )
          const latest = Editors.get(otherUid)
          if (!latest || editor.lifecycle?.disposed || latest.newState.lifecycle !== editor.lifecycle) {
            continue
          }
          Editors.set(otherUid, latest.oldState, synchronizedEditor)
          EditorCodeLens.requestIfChanged(editor, synchronizedEditor)
          EditorDocumentLinks.requestIfChanged(editor, synchronizedEditor)
          if (deferGutterDecorations) {
            ScheduleGutterDecorations.schedule(synchronizedEditor)
          }
          if (editorDiagnosticEffect.isActive(editor, synchronizedEditor)) {
            editorDiagnosticEffect.schedule(editor, synchronizedEditor)
          }
        }
      }
      if (shouldFormatAfterSave) {
        setTimeout(() => {
          if (!Editors.get(uid)) {
            return
          }
          void formatAfterSave(uid, finalEditor)
        }, 0)
      }
      if (lines !== finalEditor.lines && !isUntitledFile(finalEditor.uri)) {
        AutoSave.schedule(uid, (token) => saveAfterDelay(uid, token))
      } else if (modified && !finalEditor.modified) {
        AutoSave.dispose(uid)
      }
      return returnState ? finalEditor : undefined
    })
  }
  stateCommands?.add(command)
  return command
}

export const wrapFocusCommand = (fn: (editor: EditorState) => EditorState | Promise<EditorState>, returnState = true) => {
  const command = wrapCommand(
    (editor: EditorState, widgetRevision: number | undefined) => {
      if (editor.widgetRevision !== widgetRevision && editor.focus !== WhenExpression.FocusEditorText) {
        return editor
      }
      return fn(editor)
    },
    false,
    returnState,
  )
  const focusCommand = (uid: number) => {
    // DOM focus events can arrive while a queued command is still opening a widget.
    const widgetRevision = Editors.get(uid)?.newState.widgetRevision
    return command(uid, widgetRevision)
  }
  stateCommands?.add(focusCommand)
  return focusCommand
}

// Mouse positions are replaceable; edits and explicit navigation remain ordered.
// Check before starting provider work and again before committing its result.
export const wrapLatestCommand = (fn: (editor: EditorState, ...args: any[]) => Promise<EditorState>, returnState = true) => {
  const latest = new Map<number, object>()
  const latestCommand = async (uid: number, ...args: any[]) => {
    const token = {}
    latest.set(uid, token)
    const command = wrapCommand(
      async (editor: EditorState) => {
        if (latest.get(uid) !== token) return editor
        const result = await fn(editor, ...args)
        return latest.get(uid) === token ? result : editor
      },
      false,
      returnState,
    )
    try {
      return await command(uid)
    } finally {
      if (latest.get(uid) === token) latest.delete(uid)
    }
  }
  stateCommands?.add(latestCommand)
  return latestCommand
}

// Optional provider work must not hold the editing queue while another worker responds.
export const wrapDeferredCommand = (fn: (editor: EditorState, ...args: any[]) => Promise<EditorState>, returnState = true) => {
  const apply = wrapCommand(
    (editor: EditorState, snapshot: EditorState, result: EditorState) => DeferredEditorState.merge(editor, snapshot, result),
    false,
    returnState,
  )
  const deferredCommand = async (uid: number, ...args: any[]) => {
    const snapshot = await EditorCommandQueue.enqueue(uid, async () => Editors.get(uid)?.newState)
    if (!snapshot) {
      return undefined
    }
    const result = await fn(snapshot, ...args)
    return apply(uid, snapshot, result)
  }
  stateCommands?.add(deferredCommand)
  return deferredCommand
}
