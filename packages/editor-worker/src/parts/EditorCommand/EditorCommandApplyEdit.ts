import * as Assert from '../Assert/Assert.ts'
import * as Editor from '../Editor/Editor.ts'
import * as SnippetTabStops from '../SnippetTabStops/SnippetTabStops.ts'

/**
The optional tab stops are ranges in the document after the edit, in the order
in which the tab key visits them. The first one is expected to be selected.
*/
export const applyEdit = async (
  editor: any,
  changes: readonly any[],
  selectionChanges?: Uint32Array,
  tabStops?: readonly SnippetTabStops.SnippetTabStopRange[],
) => {
  Assert.object(editor)
  Assert.array(changes)
  const newEditor = await Editor.scheduleDocumentAndCursorsSelections(editor, changes, { selectionChanges })
  if (!tabStops) {
    return newEditor
  }
  return {
    ...newEditor,
    snippetTabStops: SnippetTabStops.create(newEditor.lines, tabStops),
  }
}
