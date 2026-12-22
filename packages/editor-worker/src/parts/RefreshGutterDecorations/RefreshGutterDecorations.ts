import { RendererWorker } from '@lvce-editor/rpc-registry'
import type { EditorState } from '../State/State.ts'
import * as EditorStates from '../EditorStates/EditorStates.ts'
import { getEditorGutterDecorations } from '../GetEditorGutterDecorations/GetEditorGutterDecorations.ts'

export const refreshGutterDecorations = async (editor: EditorState): Promise<EditorState> => {
  const gutterDecorations = await getEditorGutterDecorations(editor)
  return {
    // eslint-disable-next-line virtual-dom/no-stale-state-after-await -- returns the next state derived from its input; the per-editor command queue serializes updates and the caller commits the result
    ...editor,
    gutterDecorations,
  }
}

export const refreshGutterDecorationsAll = async (): Promise<void> => {
  await Promise.all(
    EditorStates.getKeys().map(async (key) => {
      const editor = EditorStates.get(Number(key))?.newState
      if (!editor) {
        return
      }
      const refreshedEditor = await refreshGutterDecorations(editor)
      const latest = EditorStates.get(editor.id)
      if (!latest) {
        return
      }
      EditorStates.set(editor.id, latest.oldState, {
        ...latest.newState,
        gutterDecorations: refreshedEditor.gutterDecorations,
      })
      await RendererWorker.invoke('Editor.renderPending', editor.id)
    }),
  )
}
