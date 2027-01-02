import type { EditorState } from '../State/State.ts'
import { getReplacementChanges } from '../GetReplacementChanges/GetReplacementChanges.ts'

// The changes that were applied to some lines to get the lines of an edited editor.
export interface TextEdit {
  readonly changes: readonly any[]
  readonly oldLines: readonly string[]
}

export interface DocumentCommit {
  readonly applicationId: string | undefined
  // Applying the changes to the old lines with TextDocument.applyEdits gives the new lines.
  readonly changes: readonly any[]
  readonly newLines: readonly string[]
  readonly oldLines: readonly string[]
  readonly uri: string
  readonly version: number
}

type DocumentListener = (commit: DocumentCommit) => void

// The text shared by all editors with the same uri and application.
interface EditorDocument {
  readonly applicationId: string | undefined
  readonly key: string
  lines: readonly string[]
  readonly uids: Set<number>
  readonly uri: string
  version: number
}

const documents = new Map<string, EditorDocument>()
const documentsByUid = new Map<number, EditorDocument>()
const listeners = new Set<DocumentListener>()
const pendingCommits: DocumentCommit[] = []

const notifyListener = (listener: DocumentListener, commit: DocumentCommit): void => {
  try {
    listener(commit)
  } catch (error) {
    // A failing listener must not interrupt the edit or hide the commit from other listeners.
    console.warn('Failed to handle document change:', error)
  }
}

const notifyListeners = (commit: DocumentCommit): void => {
  pendingCommits.push(commit)
  if (pendingCommits.length > 1) {
    // A listener changed text. Every listener gets the current commit first.
    return
  }
  for (const pendingCommit of pendingCommits) {
    for (const listener of listeners) {
      notifyListener(listener, pendingCommit)
    }
  }
  pendingCommits.length = 0
}

const commit = (document: EditorDocument, newLines: readonly string[], edit: TextEdit | undefined): void => {
  const oldLines = document.lines
  // Changes that were made to other lines don't describe the difference to the current text.
  const isCurrentEdit = edit && (edit.oldLines === oldLines || getReplacementChanges(edit.oldLines, oldLines).length === 0)
  const changes = isCurrentEdit ? edit.changes : getReplacementChanges(oldLines, newLines)
  document.lines = newLines
  if (changes.length === 0) {
    return
  }
  document.version++
  const { applicationId, uri, version } = document
  if (listeners.size > 0) {
    notifyListeners({ applicationId, changes, newLines, oldLines, uri, version })
  }
}

const isLoaded = (editor: EditorState): boolean => {
  return !editor.initial && !editor.lifecycle?.disposed && Array.isArray(editor.lines) && editor.lines.length > 0
}

const join = (uid: number, previous: EditorState | undefined, next: EditorState): EditorDocument => {
  const oldDocument = documentsByUid.get(uid)
  remove(uid)
  const { applicationId, uri } = next
  // Editors without uri don't share their text, like in EditorCommandQueue.
  const key = JSON.stringify([applicationId ?? null, uri || uid])
  let document = documents.get(key)
  if (!document) {
    document = {
      applicationId,
      key,
      // A renamed document keeps its text and version.
      lines: oldDocument && previous ? previous.lines : next.lines,
      uids: new Set(),
      uri,
      version: oldDocument ? oldDocument.version : 1,
    }
    documents.set(key, document)
  }
  document.uids.add(uid)
  documentsByUid.set(uid, document)
  return document
}

// Called with every stored editor state, in the same call that stores it.
export const update = (uid: number, previous: EditorState | undefined, next: EditorState, edit?: TextEdit): void => {
  if (!isLoaded(next)) {
    remove(uid)
    return
  }
  const current = documentsByUid.get(uid)
  const isSameDocument = current && current.uri === next.uri && current.applicationId === next.applicationId
  if (isSameDocument && previous?.lines === next.lines) {
    // Another editor of this document can already have newer text that was not copied to this editor yet.
    return
  }
  const document = isSameDocument ? current : join(uid, previous, next)
  if (document.lines !== next.lines) {
    commit(document, next.lines, edit)
  }
}

export const remove = (uid: number): void => {
  const document = documentsByUid.get(uid)
  if (!document) {
    return
  }
  documentsByUid.delete(uid)
  document.uids.delete(uid)
  if (document.uids.size === 0) {
    documents.delete(document.key)
  }
}

export const clear = (): void => {
  documents.clear()
  documentsByUid.clear()
}

// The version starts at 1 and goes up by one with every text change while the document is open.
export const getVersion = (uid: number): number | undefined => {
  return documentsByUid.get(uid)?.version
}

/**
Calls the listener synchronously for every text change, in order, after the
new text has been stored. Returns a function that removes the listener.
*/
export const subscribe = (listener: DocumentListener): (() => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
