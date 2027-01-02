import * as ApplicationExtensionRpc from '../ApplicationExtensionRpc/ApplicationExtensionRpc.ts'
import * as EditorStates from '../EditorStates/EditorStates.ts'

interface OpenDocument {
  readonly languageId: string
  readonly uri: string
}

type ApplicationId = string | undefined

const state = { scheduled: false }

// Last documents sent for each application, serialized for the comparison.
const sent = new Map<ApplicationId, string>()

const getOpenDocuments = (): Map<ApplicationId, readonly OpenDocument[]> => {
  const documents = new Map<ApplicationId, readonly OpenDocument[]>()
  for (const key of EditorStates.getKeys()) {
    const { applicationId, languageId, uri } = EditorStates.get(Number(key)).newState
    // The language is unknown until the editor has loaded its content.
    if (languageId) {
      documents.set(applicationId, [...(documents.get(applicationId) ?? []), { languageId, uri }])
    }
  }
  return documents
}

const send = async (applicationId: ApplicationId, documents: readonly OpenDocument[]): Promise<void> => {
  try {
    await ApplicationExtensionRpc.invoke(applicationId, 'Extensions.handleOpenDocumentsChanged', documents)
  } catch {
    // Older extension management workers don't track open documents, and the application can already be closed.
  }
}

const flush = (): void => {
  state.scheduled = false
  const documents = getOpenDocuments()
  const applicationIds = new Set([...sent.keys(), ...documents.keys()])
  for (const applicationId of applicationIds) {
    const applicationDocuments = documents.get(applicationId) ?? []
    const serialized = JSON.stringify(applicationDocuments)
    if (sent.get(applicationId) === serialized) {
      continue
    }
    if (applicationDocuments.length === 0) {
      sent.delete(applicationId)
    } else {
      sent.set(applicationId, serialized)
    }
    void send(applicationId, applicationDocuments)
  }
}

// Extensions can be stopped when none of their documents is open. The message is
// sent in the same task as the change, before providers are asked for the new document.
export const notifyOpenDocuments = (): void => {
  const { scheduled } = state
  if (scheduled) {
    return
  }
  state.scheduled = true
  queueMicrotask(flush)
}

// Not used by embedded editors: their host is a different worker, and its
// documents would replace the ones of the actual editor worker.
export const initialize = (): void => {
  EditorStates.setDocumentsListener(notifyOpenDocuments)
}
