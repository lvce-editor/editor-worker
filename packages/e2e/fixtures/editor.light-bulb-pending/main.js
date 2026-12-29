import { activate as activateExtensionApi, registerCodeActionsProvider, registerCommand, registerDiagnosticProvider } from '@lvce-editor/api'

const languageId = 'light-bulb-pending'

const codeActionsResult = Promise.withResolvers()

await activateExtensionApi()
registerDiagnosticProvider({
  id: 'light-bulb-pending',
  languageId,
  async provideDiagnostics() {
    return [
      {
        columnIndex: 0,
        endColumnIndex: 7,
        endRowIndex: 0,
        message: 'Fixable problem',
        rowIndex: 0,
        type: 'error',
      },
    ]
  },
})
registerCodeActionsProvider({
  id: 'light-bulb-pending',
  languageId,
  async provideCodeActions() {
    await codeActionsResult.promise
    return [{ edits: [], kind: 'quickfix', name: 'Fix problem' }]
  },
})
registerCommand({
  id: 'lightBulbPending.resolve',
  execute() {
    codeActionsResult.resolve()
  },
})
