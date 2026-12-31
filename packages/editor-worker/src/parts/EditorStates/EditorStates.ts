import * as ViewletRegistry from '@lvce-editor/viewlet-registry'
import type { EditorState } from '../State/State.ts'

const editorStates = ViewletRegistry.create<EditorState>()

export const { clear, diff, getCommandIds, registerCommands, wrapCommand, wrapGetter } = editorStates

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

export const set = (id: number, oldEditor: EditorState, newEditor: EditorState): void => {
  const previous = (editorStates.get(id) as ViewletRegistry.StateTuple<EditorState> | undefined)?.newState
  editorStates.set(id, oldEditor, newEditor)
  if (documentsListener.current && !isSameDocument(previous, newEditor)) {
    documentsListener.current()
  }
}

export const dispose = (id: number): void => {
  editorStates.dispose(id)
  documentsListener.current?.()
}
