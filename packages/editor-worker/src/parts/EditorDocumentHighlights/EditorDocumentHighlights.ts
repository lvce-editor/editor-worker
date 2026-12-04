import type { DocumentHighlight } from '../DocumentHighlight/DocumentHighlight.ts'
import type { EditorState } from '../State/State.ts'
import * as EditorCommandQueue from '../EditorCommandQueue/EditorCommandQueue.ts'
import * as EditorStates from '../EditorStates/EditorStates.ts'
import * as GetDocumentHighlights from '../GetDocumentHighlights/GetDocumentHighlights.ts'
import * as RendererWorker from '../RendererWorker/RendererWorker.ts'
import * as TextDocument from '../TextDocument/TextDocument.ts'
import * as UpdateDerivedState from '../UpdateDerivedState/UpdateDerivedState.ts'

// Wait until cursor movement and typing settle before asking extensions.
export const documentHighlightDelay = 100

const timeouts = new Map<number, ReturnType<typeof setTimeout>>()

const canRequest = (editor: EditorState): boolean => {
  const { documentHighlightsEnabled, initial, largeFile, loadError, selections } = editor
  return (
    Boolean(documentHighlightsEnabled) &&
    !initial &&
    !largeFile &&
    !loadError &&
    selections?.length === 4 &&
    selections[0] === selections[2] &&
    selections[1] === selections[3]
  )
}

const selectionsEqual = (left: Uint32Array, right: Uint32Array): boolean => {
  if (left === right) {
    return true
  }
  return left.length === right.length && left.every((value, index) => value === right[index])
}

const highlightsEqual = (left: readonly DocumentHighlight[] = [], right: readonly DocumentHighlight[]): boolean => {
  return (
    left.length === right.length &&
    left.every((highlight, index) => {
      const other = right[index]
      return (
        highlight.kind === other.kind &&
        highlight.startRowIndex === other.startRowIndex &&
        highlight.startColumnIndex === other.startColumnIndex &&
        highlight.endRowIndex === other.endRowIndex &&
        highlight.endColumnIndex === other.endColumnIndex
      )
    })
  )
}

const isSameRequest = (snapshot: EditorState, current: EditorState): boolean => {
  return (
    current.lines === snapshot.lines &&
    current.uri === snapshot.uri &&
    current.languageId === snapshot.languageId &&
    current.lifecycle === snapshot.lifecycle &&
    Boolean(current.documentHighlightsEnabled) &&
    selectionsEqual(current.selections, snapshot.selections)
  )
}

const request = async (uid: number): Promise<void> => {
  const snapshot = EditorStates.get(uid)?.newState
  if (!snapshot || !canRequest(snapshot)) {
    return
  }
  const [rowIndex, columnIndex] = snapshot.selections
  // A cursor placed past the end of a line must not resolve to an offset on the next line.
  const offset = TextDocument.offsetAt(snapshot, rowIndex, Math.min(columnIndex, snapshot.lines[rowIndex]?.length ?? 0))
  const documentHighlights = await GetDocumentHighlights.getDocumentHighlights(snapshot, offset)
  try {
    const committed = await EditorCommandQueue.enqueue(uid, async () => {
      const current = EditorStates.get(uid)?.newState
      if (!current || !isSameRequest(snapshot, current) || highlightsEqual(current.documentHighlights, documentHighlights)) {
        return false
      }
      const nextState = await UpdateDerivedState.updateDerivedState(current, { ...current, documentHighlights })
      const latest = EditorStates.get(uid)
      if (!latest || latest.newState !== current || current.lifecycle?.disposed) {
        return false
      }
      EditorStates.set(uid, latest.oldState, nextState)
      return true
    })
    if (committed) {
      await RendererWorker.invoke('Editor.renderPending', uid)
    }
  } catch {
    // Document highlights are optional and should never interrupt editing.
  }
}

export const cancel = (uid: number): void => {
  const timeout = timeouts.get(uid)
  if (timeout === undefined) {
    return
  }

  clearTimeout(timeout)
  timeouts.delete(uid)
}

export const scheduleIfChanged = (oldState: EditorState, newState: EditorState): void => {
  const { uid } = newState
  if (!canRequest(newState)) {
    cancel(uid)
    return
  }
  if (
    !oldState.initial &&
    oldState.documentHighlightsEnabled &&
    oldState.lines === newState.lines &&
    oldState.uri === newState.uri &&
    selectionsEqual(oldState.selections, newState.selections)
  ) {
    return
  }
  cancel(uid)
  timeouts.set(
    uid,
    setTimeout(() => {
      timeouts.delete(uid)
      void request(uid)
    }, documentHighlightDelay),
  )
}
