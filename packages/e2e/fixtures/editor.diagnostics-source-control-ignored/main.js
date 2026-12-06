import { activate as activateExtensionApi, registerDiagnosticProvider, registerSourceControlProvider } from '@lvce-editor/api'

await activateExtensionApi()
registerSourceControlProvider({
  id: 'source-control-ignored',
  getChangedFiles() {
    return []
  },
  getFileDecorations(uris) {
    return uris.filter((uri) => uri.includes('/build/')).map((uri) => ({ decoration: 'ignore', uri }))
  },
  isActive() {
    return true
  },
})
registerDiagnosticProvider({
  id: 'source-control-ignored-diagnostics',
  languageId: 'source-control-ignored',
  provideDiagnostics() {
    return [
      {
        rowIndex: 0,
        columnIndex: 1,
        endRowIndex: 0,
        endColumnIndex: 4,
        message: 'unused variable',
        type: 'warning',
      },
    ]
  },
})
