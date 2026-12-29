import type {
  EditorGutterCommandDecoration,
  EditorGutterDecoration,
  EditorGutterDecorationType,
} from '../EditorGutterDecoration/EditorGutterDecoration.ts'
import type { EditorState } from '../State/State.ts'
import * as ApplicationExtensionRpc from '../ApplicationExtensionRpc/ApplicationExtensionRpc.ts'
import * as TextDocument from '../TextDocument/TextDocument.ts'

interface ProviderDecoration {
  readonly args?: unknown
  readonly commandId?: unknown
  readonly label?: unknown
  readonly rowIndex?: unknown
  readonly type?: unknown
}

const validTypes: ReadonlySet<EditorGutterDecorationType> = new Set(['added', 'deleted', 'modified'])

const isProviderDecoration = (value: unknown): value is ProviderDecoration => {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

const getProviderDecoration = (decoration: ProviderDecoration): EditorGutterDecoration | undefined => {
  const rowIndex = decoration.rowIndex as number
  if (decoration.type === 'command') {
    if (
      typeof decoration.label !== 'string' ||
      decoration.label === '' ||
      typeof decoration.commandId !== 'string' ||
      decoration.commandId === '' ||
      (decoration.args !== undefined && !Array.isArray(decoration.args))
    ) {
      return undefined
    }
    const commandDecoration: EditorGutterCommandDecoration = {
      commandId: decoration.commandId,
      label: decoration.label,
      rowIndex,
      type: 'command',
      ...(decoration.args !== undefined && { args: decoration.args as readonly unknown[] }),
    }
    return commandDecoration
  }
  if (typeof decoration.type === 'string' && validTypes.has(decoration.type as EditorGutterDecorationType)) {
    return { rowIndex, type: decoration.type as EditorGutterDecorationType }
  }
  return undefined
}

const getProviderDecorations = (results: unknown): readonly EditorGutterDecoration[] => {
  if (!Array.isArray(results)) {
    return []
  }
  const decorations: EditorGutterDecoration[] = []
  for (const result of results) {
    if (!Array.isArray(result)) {
      continue
    }
    for (const decoration of result) {
      if (!isProviderDecoration(decoration) || !Number.isSafeInteger(decoration.rowIndex) || (decoration.rowIndex as number) < 0) {
        continue
      }
      const validDecoration = getProviderDecoration(decoration)
      if (validDecoration) {
        decorations.push(validDecoration)
      }
    }
  }
  return decorations
}

export const getEditorGutterDecorations = async (editor: EditorState): Promise<readonly EditorGutterDecoration[]> => {
  if (editor.largeFile) {
    return []
  }
  const textDocument = {
    languageId: editor.languageId,
    text: TextDocument.getText(editor),
    uri: editor.uri,
  }
  try {
    const results = await ApplicationExtensionRpc.invoke(
      editor.applicationId,
      'Extensions.executeProvidersByEvent',
      'onEditorGutterDecoration',
      'ExtensionApi.executeEditorGutterDecorationProvider',
      textDocument,
    )
    return getProviderDecorations(results)
  } catch {
    return []
  }
}
