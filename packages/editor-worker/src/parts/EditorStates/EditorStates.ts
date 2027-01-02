import * as ViewletRegistry from '@lvce-editor/viewlet-registry'
import type { EditorState } from '../State/State.ts'
import * as EditorDocuments from '../EditorDocuments/EditorDocuments.ts'

const editorStates = ViewletRegistry.create<EditorState>()

// States are only stored with `set`, so that no text change is missed by EditorDocuments.
export const { diff, getCommandIds, registerCommands, wrapGetter } = editorStates

const documentsListener: { current: (() => void) | undefined } = { current: undefined }

// Called when an editor is added or removed, or when it shows a different document.
export const setDocumentsListener = (listener: (() => void) | undefined): void => {
  documentsListener.current = listener
}

const isSameDocument = (previous: EditorState | undefined, next: EditorState): boolean => {
  return previous?.uri === next.uri && previous.languageId === next.languageId && previous.applicationId === next.applicationId
}

export const get = (id: number): ViewletRegistry.StateTuple<EditorState> => {
  return editorStates.get(id)
}

export const getKeys = (): readonly string[] => {
  const keys = editorStates.getKeys()
  return keys.map(String)
}

export const set = (id: number, oldEditor: EditorState, newEditor: EditorState, edit?: EditorDocuments.TextEdit): void => {
  const previous = (editorStates.get(id) as ViewletRegistry.StateTuple<EditorState> | undefined)?.newState
  editorStates.set(id, oldEditor, newEditor)
  EditorDocuments.update(id, previous, newEditor, edit)
  if (documentsListener.current && !isSameDocument(previous, newEditor)) {
    documentsListener.current()
  }
}

// Stores the text of an edited editor together with the changes that were applied to the previous text.
export const setText = (oldEditor: EditorState, editor: EditorState, newEditor: EditorState, changes: readonly any[]): void => {
  if (editor.lifecycle?.disposed) {
    return
  }
  set(editor.uid, oldEditor, newEditor, { changes, oldLines: editor.lines })
}

export const clear = (): void => {
  editorStates.clear()
  EditorDocuments.clear()
}

export const dispose = (id: number): void => {
  editorStates.dispose(id)
  EditorDocuments.remove(id)
  documentsListener.current?.()
}
