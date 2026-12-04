import { activate as activateExtensionApi, registerCommand, registerDiagnosticProvider } from '@lvce-editor/api'

const pendingRequests = []
const waitingForRequest = []

const diagnosticProvider = {
  id: 'diagnostics-scroll-race',
  languageId: 'diagnostics-scroll-race',
  provideDiagnostics() {
    const result = Promise.withResolvers()
    pendingRequests.push(result)
    for (const resolve of waitingForRequest.splice(0)) {
      resolve()
    }
    return result.promise
  },
}

const resolvePending = (diagnostics) => {
  const requests = pendingRequests.splice(0)
  if (requests.length === 0) {
    throw new Error('No pending diagnostics request')
  }
  for (const request of requests) {
    request.resolve(diagnostics)
  }
}

await activateExtensionApi()
registerDiagnosticProvider(diagnosticProvider)
registerCommand({
  id: 'diagnosticsScroll.waitForPendingRequest',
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
  id: 'diagnosticsScroll.resolveEmpty',
  execute() {
    resolvePending([])
  },
})
registerCommand({
  id: 'diagnosticsScroll.resolveMany',
  execute(revision = 1, count = 120) {
    resolvePending(
      Array.from({ length: count }, (_, rowIndex) => ({
        code: `diagnostics-scroll-race-${revision}-${rowIndex}`,
        columnIndex: 1,
        endColumnIndex: 2,
        endRowIndex: rowIndex,
        message: `Delayed diagnostic ${revision} on row ${rowIndex}`,
        rowIndex,
        source: 'test',
        type: 'error',
      })),
    )
  },
})
registerCommand({
  id: 'diagnosticsScroll.resolveSingle',
  execute(rowIndex = 40) {
    resolvePending([
      {
        code: 'diagnostics-scroll-race',
        columnIndex: 0,
        endColumnIndex: 7,
        endRowIndex: rowIndex,
        message: 'Delayed diagnostic',
        rowIndex,
        source: 'test',
        type: 'error',
      },
    ])
  },
})
