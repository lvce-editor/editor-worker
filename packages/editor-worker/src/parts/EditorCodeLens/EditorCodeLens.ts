import type { EditorState } from '../State/State.ts'
import * as ApplicationExtensionRpc from '../ApplicationExtensionRpc/ApplicationExtensionRpc.ts'
import * as EditorCommandQueue from '../EditorCommandQueue/EditorCommandQueue.ts'
import * as EditorStates from '../EditorStates/EditorStates.ts'
import * as RendererWorker from '../RendererWorker/RendererWorker.ts'
import * as UpdateDerivedState from '../UpdateDerivedState/UpdateDerivedState.ts'
import { getDocument, sameDocument } from './CodeLensDocument.ts'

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

const request = async (editor: EditorState): Promise<void> => {
  try {
    const result = await ApplicationExtensionRpc.invoke(editor.applicationId, 'Extensions.executeCodeLensProviders', getDocument(editor))
    if (!Array.isArray(result) || result.length === 0) {
      return
    }
    const codeLensRows = toRows(result, editor.lines.length)
    if (Object.keys(codeLensRows).length === 0) {
      return
    }
    const committed = await EditorCommandQueue.enqueue(editor.uid, async () => {
      const current = EditorStates.get(editor.uid)
      if (!current?.newState.codeLensEnabled || !sameDocument(editor, current.newState)) {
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

export const requestIfChanged = (oldState: EditorState, newState: EditorState): void => {
  if (
    newState.codeLensEnabled &&
    !newState.initial &&
    !newState.largeFile &&
    !newState.loadError &&
    (oldState.initial || !oldState.codeLensEnabled || !sameDocument(oldState, newState))
  ) {
    void request(newState)
  }
}
