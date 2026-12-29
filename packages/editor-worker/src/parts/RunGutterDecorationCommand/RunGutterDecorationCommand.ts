import { ExtensionManagementWorker } from '@lvce-editor/rpc-registry'
import type { EditorState } from '../State/State.ts'

/**
Runs the command behind a gutter command button. The row and command index come from the button's data attributes,
which are resolved against the decorations currently in the editor state. The editor selection is not changed.
*/
export const runGutterDecorationCommand = async (state: EditorState, rowIndex: string, commandIndex: string): Promise<EditorState> => {
  const { gutterDecorations } = state
  const row = Number(rowIndex)
  const index = Number(commandIndex)
  const commandDecorations = gutterDecorations.filter((decoration) => decoration.type === 'command' && decoration.rowIndex === row)
  const decoration = commandDecorations[index]
  if (!decoration || decoration.type !== 'command') {
    return state
  }
  try {
    await ExtensionManagementWorker.invoke('Extensions.executeCommand', decoration.commandId, ...(decoration.args ?? []))
  } catch {
    // The extension command failed; the editor state is unchanged.
  }
  return state
}
