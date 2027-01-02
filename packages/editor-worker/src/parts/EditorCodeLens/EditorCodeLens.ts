import type { EditorState } from '../State/State.ts'
import * as ApplicationExtensionRpc from '../ApplicationExtensionRpc/ApplicationExtensionRpc.ts'
import * as EditorCommandQueue from '../EditorCommandQueue/EditorCommandQueue.ts'
import * as EditorStates from '../EditorStates/EditorStates.ts'
import * as RendererWorker from '../RendererWorker/RendererWorker.ts'
import * as UpdateDerivedState from '../UpdateDerivedState/UpdateDerivedState.ts'
import { getDocument, sameDocument, sameDocumentIdentity } from './CodeLensDocument.ts'

interface CodeLens {
  readonly action?: string
  readonly extensionId: string
  readonly id: number
  readonly label: string
  readonly providerId: string
}

export type CodeLensRows = Readonly<Record<number, readonly CodeLens[]>>

interface ProviderResult {
  readonly extensionId: string
  readonly lenses: readonly {
    readonly rowIndex: number
    readonly label: string
    readonly action?: string
  }[]
  readonly providerId: string
}

const lensIds = { next: 0 }

const DEFAULT_CODE_LENS_DELAY = 500

interface PendingRequest {
  timer: ReturnType<typeof setTimeout> | undefined
}

// Editors whose text changed since the last provider query. Their rows are
// kept in place until the delayed query completes or is cancelled.
const pendingRequests = new Map<number, PendingRequest>()

export const hasPendingRequest = (uid: number): boolean => pendingRequests.has(uid)

export const cancelPendingRequest = (uid: number): void => {
  const pending = pendingRequests.get(uid)
  if (!pending) {
    return
  }
  clearTimeout(pending.timer)
  pendingRequests.delete(uid)
}

const toRows = (result: readonly ProviderResult[], lineCount: number): CodeLensRows => {
  const rows: Record<number, CodeLens[]> = Object.create(null)
  for (const { extensionId, lenses, providerId } of result) {
    const validLenses = lenses.filter(
      (lens) => lens && Number.isSafeInteger(lens.rowIndex) && lens.rowIndex >= 0 && lens.rowIndex < lineCount && typeof lens.label === 'string',
    )
    for (const lens of validLenses) {
      const row = (rows[lens.rowIndex] ||= [])
      row.push({
        ...(typeof lens.action === 'string' && { action: lens.action }),
        extensionId,
        id: lensIds.next++,
        label: lens.label,
        providerId,
      })
    }
  }
  return rows
}

const isSameLens = (left: CodeLens, right: CodeLens | undefined): boolean => {
  return (
    left.action === right?.action && left.extensionId === right?.extensionId && left.label === right.label && left.providerId === right.providerId
  )
}

const isSameRows = (left: CodeLensRows, right: CodeLensRows): boolean => {
  const rowIndices = Object.keys(left)
  return (
    rowIndices.length === Object.keys(right).length &&
    rowIndices.every((key) => {
      const rowIndex = Number(key)
      const leftLenses = left[rowIndex]
      const rightLenses = Object.hasOwn(right, key) ? right[rowIndex] : []
      return leftLenses.length === rightLenses.length && leftLenses.every((lens, index) => isSameLens(lens, rightLenses[index]))
    })
  )
}

const isEligible = (editor: EditorState): boolean => {
  return editor.codeLensEnabled === true && !editor.initial && !editor.largeFile && !editor.loadError
}

// `force` is used by explicit refreshes (for example after an extension is disabled).
// Those must replace stale rows, including with an empty result. Ordinary document
// requests keep the previous rows on an empty result to avoid flicker while typing.
const request = async (editor: EditorState, force = false): Promise<void> => {
  try {
    const result = await ApplicationExtensionRpc.invoke(editor.applicationId, 'Extensions.executeCodeLensProviders', getDocument(editor))
    if (!Array.isArray(result)) {
      return
    }
    if (!force && result.length === 0) {
      return
    }
    const codeLensRows = toRows(result, editor.lines.length)
    if (!force && Object.keys(codeLensRows).length === 0) {
      return
    }
    const committed = await EditorCommandQueue.enqueue(editor.uid, async () => {
      const current = EditorStates.get(editor.uid)
      // Keep unchanged lenses, also when nothing is displayed and nothing needs clearing. New ids
      // would need a render, and a click on a lens that is still displayed would find no action.
      if (
        !current?.newState.codeLensEnabled ||
        !sameDocument(editor, current.newState) ||
        isSameRows(codeLensRows, current.newState.codeLensRows ?? {})
      ) {
        return false
      }
      const nextState = await UpdateDerivedState.updateDerivedState(current.newState, { ...current.newState, codeLensRows })
      const latest = EditorStates.get(editor.uid)
      if (!latest || latest.newState !== current.newState || editor.lifecycle?.disposed) {
        return false
      }
      EditorStates.set(editor.uid, latest.oldState, nextState)
      return true
    })
    if (committed) {
      await RendererWorker.invoke('Editor.renderPending', editor.uid)
    }
  } catch {
    // Code lenses are optional and should never interrupt editing.
  }
}

const runPendingRequest = async (uid: number, pending: PendingRequest): Promise<void> => {
  pending.timer = undefined
  try {
    const latest = EditorStates.get(uid)?.newState
    if (latest && isEligible(latest)) {
      // The delay has ended, so an empty result must clear the rows kept while typing.
      await request(latest, true)
    }
  } finally {
    if (pendingRequests.get(uid) === pending) {
      pendingRequests.delete(uid)
    }
  }
}

// Text edits restart the delay, so providers are queried once typing has paused.
const schedulePendingRequest = (uid: number, delay: number): void => {
  cancelPendingRequest(uid)
  const pending: PendingRequest = { timer: undefined }
  pendingRequests.set(uid, pending)
  pending.timer = setTimeout(() => {
    if (!EditorStates.get(uid)) {
      cancelPendingRequest(uid)
      return
    }
    void runPendingRequest(uid, pending)
  }, delay)
}

export const requestIfChanged = (oldState: EditorState, newState: EditorState): void => {
  if (!isEligible(newState)) {
    cancelPendingRequest(newState.uid)
    return
  }
  if (oldState.initial || !oldState.codeLensEnabled || !sameDocumentIdentity(oldState, newState)) {
    cancelPendingRequest(newState.uid)
    void request(newState)
    return
  }
  if (oldState.lines !== newState.lines) {
    schedulePendingRequest(newState.uid, newState.codeLensDelay ?? DEFAULT_CODE_LENS_DELAY)
  }
}

// Re-queries providers for every open editor. Called when extensions are enabled or disabled
// so lenses from disabled extensions disappear without reopening the document.
export const refreshCodeLensAll = async (): Promise<void> => {
  for (const key of EditorStates.getKeys()) {
    const editor = EditorStates.get(Number(key))?.newState
    if (!editor || !isEligible(editor)) {
      continue
    }
    await request(editor, true)
  }
}
