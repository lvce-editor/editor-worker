import type { EditorState } from '../State/State.ts'
import * as Bidi from '../Bidi/Bidi.ts'
import * as EditOrigin from '../EditOrigin/EditOrigin.ts'
import { emptyIncrementalEdits } from '../EmptyIncrementalEdits/EmptyIncrementalEdits.ts'
import { isDefaultPlainText } from '../IsDefaultPlainText/IsDefaultPlainText.ts'
import * as SyntaxHighlightingWorker from '../SyntaxHighlightingWorker/SyntaxHighlightingWorker.ts'

export const getIncrementalEdits = async (oldState: EditorState, newState: EditorState) => {
  // Incremental edits address document rows, which can span multiple rows when they wrap.
  const isWrapped = Boolean(oldState.wrapBreaks || newState.wrapBreaks)
  if (isWrapped || newState.lifecycle?.disposed || !newState.undoStack || oldState.undoStack === newState.undoStack) {
    return emptyIncrementalEdits
  }
  const lastChanges = newState.undoStack.at(-1)
  if (lastChanges && lastChanges.length === 1) {
    const lastChange = lastChanges[0]
    if (lastChange.origin === EditOrigin.EditorType) {
      const { rowIndex } = lastChange.start
      const { lines } = newState
      const oldLine = oldState.lines[rowIndex]
      // Empty lines have no nonempty token to update; render the new token normally.
      if (oldLine.length === 0) {
        return emptyIncrementalEdits
      }
      const newLine = lines[rowIndex]
      if (Bidi.isBidi(oldLine, oldState.rtl) || Bidi.isBidi(newLine, newState.rtl)) {
        return emptyIncrementalEdits
      }
      // Renderer edit offsets address full lines, so clipped rows need a fresh visible window.
      const threshold = newState.horizontalVirtualizationThreshold ?? 500
      if (newState.deltaX !== 0 || oldLine.length > threshold || newLine.length > threshold) {
        return emptyIncrementalEdits
      }
      if (isDefaultPlainText(newState)) {
        // Match the worker's single Text-token edit, keeping visible-text work
        // in the same phase as syntax-worker incremental responses.
        return oldLine.length === newLine.length ? emptyIncrementalEdits : [{ columnIndex: 0, rowIndex: rowIndex - newState.minLineY, text: newLine }]
      }
      // @ts-ignore
      const incrementalEdits = await SyntaxHighlightingWorker.invoke(
        // @ts-ignore
        'TokenizeIncremental.tokenizeIncremental',
        newState.uid,
        // @ts-ignore
        newState.languageId,
        oldLine,
        newLine,
        rowIndex,
        newState.minLineY,
      )
      if (incrementalEdits && incrementalEdits.length === 1) {
        return incrementalEdits
      }
    }
  }
  return emptyIncrementalEdits
}
