import { RendererWorker } from '@lvce-editor/rpc-registry'
import type { EditorState } from '../State/State.ts'
import * as EditorStates from '../EditorStates/EditorStates.ts'

// These commands have renderer-owned effects in addition to editor state updates.
const rendererCommands = new Set([
  'ColorPicker.handleSliderKeyDown',
  'handleFocus',
  'handleMouseDown',
  'handleUriChange',
  'handleWorkspaceRefresh',
  'hotReload',
  'loadContent',
  'loadContentLater',
  'refreshGutterDecorationsAll',
  'renderPending',
  'setLanguageId',
  'showOverlayMessage',
  'updateDiagnostics',
])

interface PendingRender {
  // The rendered baseline when the request was sent. While it is unchanged,
  // the requested render has not run yet and will include later state.
  readonly baseline: EditorState
  readonly promise: Promise<unknown>
}

const pendingRenders = new Map<number, PendingRender>()

const forgetWhenSettled = async (uid: number, pending: PendingRender): Promise<void> => {
  try {
    await pending.promise
  } catch {
    // The event that requested this render reports its failure.
  } finally {
    if (pendingRenders.get(uid) === pending) {
      pendingRenders.delete(uid)
    }
  }
}

const requestRender = (uid: number, baseline: EditorState, preserveFocus: boolean): Promise<unknown> => {
  const promise = RendererWorker.invoke('Viewlet.requestRender', uid, preserveFocus)
  if (preserveFocus) {
    return promise
  }
  const pending: PendingRender = { baseline, promise }
  pendingRenders.set(uid, pending)
  void forgetWhenSettled(uid, pending)
  return promise
}

const getCoveringRender = (uid: number, baseline: EditorState): Promise<unknown> | undefined => {
  const pending = pendingRenders.get(uid)
  return pending && pending.baseline === baseline ? pending.promise : undefined
}

export const createCommandMap = (commands: Readonly<Record<string, unknown>>) => ({
  async 'Viewlet.executeViewletCommand'(uid: number, command: string, ...args: readonly unknown[]): Promise<void> {
    if (rendererCommands.has(command)) {
      await RendererWorker.invoke('Viewlet.executeViewletCommand', uid, command, ...args)
      return
    }
    const fn = commands[command.includes('.') ? command : `Editor.${command}`]
    if (typeof fn !== 'function') {
      throw new TypeError(`Editor event command not found: ${command}`)
    }
    const editor = EditorStates.get(uid)?.newState
    if (!editor) return
    await fn(uid, ...args)
    const instance = EditorStates.get(uid)
    const current = instance?.newState
    if (!current || editor.lifecycle?.disposed || current.lifecycle !== editor.lifecycle) return
    const preserveFocus = command === 'handleBlur'
    // Most key-up events (and other no-op events) leave the editor untouched.
    // Their render request would only schedule an empty frame and two more RPC
    // hops per keystroke. Skip it when nothing is pending, or wait for an
    // earlier request that has not rendered yet and will include this state.
    if (current === editor && !preserveFocus) {
      if (instance.oldState === current) return
      const coveringRender = getCoveringRender(uid, instance.oldState)
      if (coveringRender) {
        await coveringRender
        return
      }
    }
    // The wrapped command has released the document queue before requesting a
    // render; a diff can now run without waiting on its own command.
    // Blur can finish after another editor has gained focus. Apply its state
    // without letting the delayed render replace the current focus context.
    await requestRender(uid, instance.oldState, preserveFocus)
  },
})
