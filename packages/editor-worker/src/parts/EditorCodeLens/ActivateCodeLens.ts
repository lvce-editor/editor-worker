import type { EditorState } from '../State/State.ts'
import * as ApplicationExtensionRpc from '../ApplicationExtensionRpc/ApplicationExtensionRpc.ts'
import * as Editor from '../Editor/Editor.ts'
import { getTextChanges } from '../EditorCommand/EditorCommandApplyWorkspaceEdit.ts'
import { getDocument } from './CodeLensDocument.ts'

export const activateCodeLens = async (state: EditorState, rowIndex: string, lensId: string): Promise<EditorState> => {
  const { applicationId, codeLensEnabled, codeLensRows } = state
  const lens = codeLensRows?.[Number(rowIndex)]?.find(({ id }) => id === Number(lensId))
  if (!codeLensEnabled || !lens?.action) {
    return state
  }
  const document = getDocument(state)
  try {
    const edit = await ApplicationExtensionRpc.invoke(
      applicationId,
      'Extensions.resolveCodeLens',
      document,
      lens.extensionId,
      lens.providerId,
      lens.action,
    )
    if (
      !edit ||
      !Number.isSafeInteger(edit.offset) ||
      !Number.isSafeInteger(edit.deleted) ||
      edit.offset < 0 ||
      edit.deleted < 0 ||
      edit.offset + edit.deleted > document.text.length ||
      typeof edit.inserted !== 'string' ||
      /[\r\n]/.test(edit.inserted)
    ) {
      return state
    }
    return await Editor.scheduleDocumentAndCursorsSelections(state, getTextChanges(state, [edit]))
  } catch {
    return state
  }
}
