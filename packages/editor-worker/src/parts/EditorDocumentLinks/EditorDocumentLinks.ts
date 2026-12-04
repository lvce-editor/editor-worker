import type { DocumentLink } from '../DocumentLink/DocumentLink.ts'
import type { EditorState } from '../State/State.ts'
import * as DecorationType from '../DecorationType/DecorationType.ts'
import { sameDocument } from '../EditorCodeLens/CodeLensDocument.ts'
import * as EditorCommandQueue from '../EditorCommandQueue/EditorCommandQueue.ts'
import * as EditorStates from '../EditorStates/EditorStates.ts'
import { getDocumentLinks } from '../GetDocumentLinks/GetDocumentLinks.ts'
import * as LinkDetection from '../LinkDetection/LinkDetection.ts'
import * as RendererWorker from '../RendererWorker/RendererWorker.ts'
import * as UpdateDerivedState from '../UpdateDerivedState/UpdateDerivedState.ts'

export const documentLinksDelay = 250

const timeouts = new Map<number, ReturnType<typeof setTimeout>>()

const linksEqual = (left: readonly DocumentLink[], right: readonly DocumentLink[]): boolean =>
  left.length === right.length &&
  left.every((link, index) => {
    const other = right[index]
    return (
      link.rowIndex === other.rowIndex &&
      link.columnIndex === other.columnIndex &&
      link.endRowIndex === other.endRowIndex &&
      link.endColumnIndex === other.endColumnIndex &&
      link.target === other.target &&
      link.tooltip === other.tooltip
    )
  })

/**
Replaces the link decorations of an editor, keeping other decorations such as diagnostics.
*/
export const updateLinkDecorations = (editor: any): number[] => {
  const linkDecorations = LinkDetection.detectAllLinksAsDecorations(editor)
  const decorations: readonly number[] = editor.decorations || []
  const entries: (readonly number[])[] = []
  for (let i = 0; i < decorations.length; i += 4) {
    if (decorations[i + 2] !== DecorationType.Link) {
      entries.push(decorations.slice(i, i + 4))
    }
  }
  if (entries.length === 0) {
    return linkDecorations
  }
  for (let i = 0; i < linkDecorations.length; i += 4) {
    entries.push(linkDecorations.slice(i, i + 4))
  }
  return entries.toSorted((a, b) => a[0] - b[0]).flat()
}

const commit = async (editor: EditorState, documentLinks: readonly DocumentLink[]): Promise<boolean> => {
  const committed = await EditorCommandQueue.enqueue(editor.uid, async () => {
    const current = EditorStates.get(editor.uid)
    if (!current || editor.lifecycle?.disposed || !sameDocument(editor, current.newState)) {
      return false
    }
    const currentLinks = current.newState.documentLinks ?? []
    if (linksEqual(currentLinks, documentLinks)) {
      return false
    }
    const withLinks = { ...current.newState, documentLinks }
    const nextState = await UpdateDerivedState.updateDerivedState(current.newState, { ...withLinks, decorations: updateLinkDecorations(withLinks) })
    const latest = EditorStates.get(editor.uid)
    if (!latest || latest.newState !== current.newState || editor.lifecycle?.disposed) {
      return false
    }
    EditorStates.set(editor.uid, latest.oldState, nextState)
    return true
  })
  return committed === true
}

export const request = async (editor: EditorState): Promise<void> => {
  try {
    const documentLinks = await getDocumentLinks(editor)
    const committed = await commit(editor, documentLinks)
    if (committed) {
      await RendererWorker.invoke('Editor.renderPending', editor.uid)
    }
  } catch {
    // Document links are optional and should never interrupt editing.
  }
}

const run = (uid: number): void => {
  timeouts.delete(uid)
  const editor = EditorStates.get(uid)?.newState
  if (!editor || editor.initial || editor.largeFile || editor.loadError || editor.lifecycle?.disposed) {
    return
  }
  void request(editor)
}

export const schedule = (uid: number, delay: number): void => {
  clear(uid)
  timeouts.set(uid, setTimeout(run, delay, uid))
}

export const clear = (uid: number): void => {
  const timeout = timeouts.get(uid)
  if (timeout === undefined) {
    return
  }

  clearTimeout(timeout)
  timeouts.delete(uid)
}

export const requestIfChanged = (oldState: EditorState, newState: EditorState): void => {
  if (newState.initial || newState.largeFile || newState.loadError) {
    return
  }
  if (oldState.initial) {
    schedule(newState.uid, 0)
    return
  }
  if (!sameDocument(oldState, newState)) {
    schedule(newState.uid, documentLinksDelay)
  }
}
