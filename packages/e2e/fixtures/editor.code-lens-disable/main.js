import { activate as activateExtensionApi, registerCommand } from '@lvce-editor/api'

let enabled = true

await activateExtensionApi()
registerCommand({
  id: 'codeLensDisable.setEnabled',
  execute: (value) => {
    enabled = value === true
  },
})
registerCommand({
  id: 'codeLensDisable.provideCodeLenses',
  execute: (textDocument) => {
    if (!enabled) {
      return []
    }
    const lines = textDocument.text.split('\n')
    return lines.length > 1 ? [{ rowIndex: 1, label: 'Disable Test Lens' }] : []
  },
})
