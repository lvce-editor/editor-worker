import { activate as activateExtensionApi, registerCommand } from '@lvce-editor/api'

await activateExtensionApi()
registerCommand({
  id: 'hoverCodeLens.provideCodeLenses',
  execute: (textDocument) => {
    const lines = textDocument.text.split('\n')
    return lines.length > 1 ? [{ rowIndex: 1, label: 'Hover Test Lens' }] : []
  },
})
