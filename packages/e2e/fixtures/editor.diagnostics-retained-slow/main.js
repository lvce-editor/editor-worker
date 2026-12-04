import { activate as activateExtensionApi, registerCommand, registerDiagnosticProvider } from '@lvce-editor/api'

const pendingRequests = []
const waitingForRequest = []
let slowRequestCount = 0

await activateExtensionApi()
registerDiagnosticProvider({
  id: 'retained-slow-diagnostics',
  languageId: 'retained-diagnostics',
  provideDiagnostics(textDocument) {
    const result = Promise.withResolvers()
    const lines = textDocument.text.split('\n')
    const diagnosticRowIndex = lines.findIndex((line) => line.startsWith('x'))
    const rowIndex = diagnosticRowIndex === -1 ? Math.min(1, lines.length - 1) : diagnosticRowIndex
    pendingRequests.push({
      columnIndex: lines[rowIndex].startsWith('x') ? 1 : 0,
      index: ++slowRequestCount,
      result,
      rowIndex,
    })
    for (const resolve of waitingForRequest.splice(0)) {
      resolve()
    }
    return result.promise
  },
})
registerCommand({
  id: 'retainedDiagnostics.waitForPendingRequest',
  async execute() {
    if (pendingRequests.length > 0) {
      return
    }
    const { promise, resolve } = Promise.withResolvers()
    waitingForRequest.push(resolve)
    await promise
  },
})
registerCommand({
  id: 'retainedDiagnostics.resolveSlow',
  execute() {
    const request = pendingRequests.shift()
    if (!request) {
      throw new Error('No pending slow diagnostic request')
    }
    request.result.resolve([
      {
        columnIndex: request.columnIndex,
        endColumnIndex: request.columnIndex + 6,
        endRowIndex: request.rowIndex,
        message: `Slow ${request.index}`,
        rowIndex: request.rowIndex,
        // Alternate severities so the test can wait for each result to render.
        type: request.index % 2 === 0 ? 'warning' : 'error',
      },
    ])
  },
})
