import type { EditorState } from '../State/State.ts'
import type { LinkedEditingState } from './LinkedEditing.ts'
import * as EditorCommandQueue from '../EditorCommandQueue/EditorCommandQueue.ts'
import * as EditorStates from '../EditorStates/EditorStates.ts'
import * as ExtensionManagementEditor from '../ExtensionManagementEditor/ExtensionManagementEditor.ts'
import * as GetSelectionPairs from '../GetSelectionPairs/GetSelectionPairs.ts'
import * as RendererWorker from '../RendererWorker/RendererWorker.ts'
import * as TextDocument from '../TextDocument/TextDocument.ts'
import * as UpdateDerivedState from '../UpdateDerivedState/UpdateDerivedState.ts'
import { getActiveRanges, parseWordPattern, toLinkedEditingRanges } from './LinkedEditing.ts'

const requestDelay = 100

const timeouts = new Map<number, ReturnType<typeof setTimeout>>()

const sameSelections = (left: Uint32Array, right: Uint32Array): boolean =>
  left.length === right.length && left.every((value, i) => value === right[i])

const getLinkedEditing = async (editor: EditorState): Promise<LinkedEditingState | undefined> => {
  const [rowIndex, columnIndex] = GetSelectionPairs.getSelectionPairs(editor.selections, 0)
  const offset = TextDocument.offsetAt(editor, rowIndex, columnIndex)
  try {
    const result = await ExtensionManagementEditor.execute({
      args: [offset],
      editor,
      kind: 'linked editing range',
      method: 'provideLinkedEditingRanges',
      noProviderFoundResult: undefined,
    })
    const ranges = toLinkedEditingRanges(editor.lines, result?.ranges, offset)
    if (!ranges) {
      return undefined
    }
    return {
      lines: editor.lines,
      ranges,
      wordPattern: parseWordPattern(result.wordPattern),
    }
  } catch {
    // Linked editing is optional; extensions without this provider throw here.
    return undefined
  }
}

const request = async (uid: number): Promise<void> => {
  const snapshot = await EditorCommandQueue.enqueue(uid, async () => EditorStates.get(uid)?.newState)
  if (!snapshot || !snapshot.linkedEditingEnabled || snapshot.selections.length !== 4 || snapshot.lifecycle?.disposed) {
    return
  }
  const linkedEditing = await getLinkedEditing(snapshot)
  const committed = await EditorCommandQueue.enqueue(uid, async () => {
    const current = EditorStates.get(uid)?.newState
    if (
      !current ||
      current.lines !== snapshot.lines ||
      current.lifecycle !== snapshot.lifecycle ||
      !sameSelections(current.selections, snapshot.selections) ||
      (!linkedEditing && !current.linkedEditing)
    ) {
      return false
    }
    const nextState = await UpdateDerivedState.updateDerivedState(current, { ...current, linkedEditing })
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
}

export const dispose = (uid: number): void => {
  clearTimeout(timeouts.get(uid))
  timeouts.delete(uid)
}

const schedule = (uid: number): void => {
  clearTimeout(timeouts.get(uid))
  timeouts.set(
    uid,
    setTimeout(() => {
      timeouts.delete(uid)
      void request(uid).catch(() => {
        // ignore, linked editing must never interrupt editing
      })
    }, requestDelay),
  )
}

/**
Fetches linked editing ranges (debounced) after the cursor or the document changed,
unless the cursor is still inside the current linked ranges.
*/
export const requestIfChanged = (oldState: EditorState, newState: EditorState): void => {
  if (
    newState.linkedEditingEnabled !== true ||
    newState.initial ||
    newState.largeFile ||
    newState.loadError ||
    !newState.selections ||
    newState.selections.length !== 4
  ) {
    return
  }
  if (oldState.lines === newState.lines && oldState.selections === newState.selections && !oldState.initial) {
    return
  }
  if (getActiveRanges(newState)) {
    return
  }
  schedule(newState.uid)
}
