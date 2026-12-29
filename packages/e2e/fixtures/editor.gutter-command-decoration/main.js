import { activate as activateExtensionApi, registerCommand, registerEditorGutterDecorationProvider, showErrorMessage } from '@lvce-editor/api'

await activateExtensionApi()
registerCommand({
  id: 'test.editor-gutter-command-decoration.run',
  execute(...args) {
    return showErrorMessage(`Gutter command ran with ${args.join(' ')}`)
  },
})
registerEditorGutterDecorationProvider({
  id: 'test.editor-gutter-command-decoration',
  provideEditorGutterDecorations(textDocument) {
    const lines = textDocument.text.split('\n')
    return lines.length > 1
      ? [{ args: ['build'], commandId: 'test.editor-gutter-command-decoration.run', label: 'Run build', rowIndex: 1, type: 'command' }]
      : []
  },
})
