import { activate as activateExtensionApi, registerCommand, registerEditorGutterDecorationProvider, showErrorMessage } from '@lvce-editor/api'

let invocationCount = 0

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
    // Only the first document is decorated, so later e2e tests on the shared page are not affected.
    if (invocationCount++ > 0) {
      return []
    }
    const lines = textDocument.text.split('\n')
    return lines.length > 1
      ? [{ args: ['build'], commandId: 'test.editor-gutter-command-decoration.run', label: 'Run build', rowIndex: 1, type: 'command' }]
      : []
  },
})
