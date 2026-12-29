import type { EditorState } from '../State/State.ts'
import * as EditorCommandQueue from '../EditorCommandQueue/EditorCommandQueue.ts'
import * as EditorStates from '../EditorStates/EditorStates.ts'
import * as GetLightBulbRowIndex from '../GetLightBulbRowIndex/GetLightBulbRowIndex.ts'
import * as RendererWorker from '../RendererWorker/RendererWorker.ts'

// Wait until cursor movement settles before asking extensions.
export const lightBulbDelay = 100

interface LightBulbRequest {
  pending: boolean
  running: boolean
  timeout: ReturnType<typeof setTimeout> | undefined
}

const requests = new Map<number, LightBulbRequest>()

const selectionsEqual = (left: Uint32Array, right: Uint32Array): boolean =>
  left === right || (left.length === right.length && left.every((value, index) => value === right[index]))

const isCurrent = (snapshot: EditorState, current: EditorState): boolean =>
  current.lines === snapshot.lines &&
  current.uri === snapshot.uri &&
  current.languageId === snapshot.languageId &&
  current.lifecycle === snapshot.lifecycle &&
  !current.lifecycle?.disposed &&
  selectionsEqual(current.selections, snapshot.selections) &&
  GetLightBulbRowIndex.hasDiagnosticAtCursor(current)

const refresh = async (uid: number): Promise<void> => {
  const snapshot = EditorStates.get(uid)?.newState
  if (!snapshot || !GetLightBulbRowIndex.hasDiagnosticAtCursor(snapshot)) {
    return
  }
  // Code action providers can take seconds, for example when they lint the document.
  // They must not run inside the command queue, where they would block cursor movement and typing.
  const lightBulbRowIndex = await GetLightBulbRowIndex.getLightBulbRowIndex(snapshot)
  const committed = await EditorCommandQueue.enqueue(uid, async () => {
    const latest = EditorStates.get(uid)
    if (!latest || !isCurrent(snapshot, latest.newState) || latest.newState.lightBulbRowIndex === lightBulbRowIndex) {
      return false
    }
    EditorStates.set(uid, latest.oldState, { ...latest.newState, lightBulbRowIndex })
    return true
  })
  if (committed) {
    await RendererWorker.invoke('Editor.renderPending', uid)
  }
}

// At most one provider request runs per editor. Cursor positions reached in the
// meantime are coalesced into a single request for the latest position.
const run = async (uid: number, request: LightBulbRequest): Promise<void> => {
  request.timeout = undefined
  request.pending = true
  if (request.running) {
    return
  }
  request.running = true
  try {
    while (request.pending) {
      request.pending = false
      await refresh(uid)
    }
  } catch {
    // The light bulb is optional and should never interrupt editing.
  } finally {
    request.running = false
  }
}

export const cancel = (uid: number): void => {
  const request = requests.get(uid)
  if (!request) {
    return
  }
  clearTimeout(request.timeout)
  request.timeout = undefined
  request.pending = false
}

export const dispose = (uid: number): void => {
  cancel(uid)
  requests.delete(uid)
}

export const scheduleIfChanged = (oldState: EditorState, newState: EditorState): void => {
  const { uid } = newState
  if (oldState.lines !== newState.lines || !GetLightBulbRowIndex.hasDiagnosticAtCursor(newState)) {
    cancel(uid)
    return
  }
  if (!GetLightBulbRowIndex.shouldUpdateLightBulb(oldState, newState)) {
    return
  }
  let request = requests.get(uid)
  if (!request) {
    request = { pending: false, running: false, timeout: undefined }
    requests.set(uid, request)
  }
  clearTimeout(request.timeout)
  request.timeout = setTimeout(run, lightBulbDelay, uid, request)
}
