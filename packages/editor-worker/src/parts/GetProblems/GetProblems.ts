import type { Problem } from '../Problem/Problem.ts'
import * as Editors from '../EditorStates/EditorStates.ts'

export const getProblems = async (): Promise<readonly Problem[]> => {
  const keys = Editors.getKeys()
  const diagnostics = keys.flatMap((key) => {
    const numericKey = Number(key)
    const editor = Editors.get(numericKey)
    if (!editor?.newState) {
      return []
    }
    return editor.newState.diagnostics.map((diagnostic: Problem) => ({
      ...diagnostic,
      // The editor that reported the diagnostic; its uri can differ, for example for eslint.config.js.
      editorUri: editor.newState.uri,
      uri: diagnostic.uri || editor.newState.uri,
    }))
  })
  return diagnostics
}
