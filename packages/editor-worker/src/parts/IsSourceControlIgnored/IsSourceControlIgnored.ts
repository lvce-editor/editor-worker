import * as ApplicationRpc from '../ApplicationRpc/ApplicationRpc.ts'

interface CachedIgnoredState {
  readonly applicationId: string | undefined
  readonly ignored: Promise<boolean>
  readonly uri: string
}

const ignoredDecorations = new Set(['ignore', 'ignored'])

const cache = new Map<number, CachedIgnoredState>()

const RE_SCHEME = /^([a-z][\d+.a-z-]*):\/\//i

const getScheme = (uri: string): string => {
  const match = RE_SCHEME.exec(uri)
  return match ? match[1] : ''
}

const toComparableUri = (uri: string): string => {
  return uri.startsWith('file://') ? uri.slice('file://'.length) : uri
}

const isIgnoredDecoration = (decoration: unknown, uri: string): boolean => {
  if (!decoration || typeof decoration !== 'object') {
    return false
  }
  const { decoration: type, uri: decorationUri } = decoration as { readonly decoration?: unknown; readonly uri?: unknown }
  return (
    typeof type === 'string' &&
    ignoredDecorations.has(type) &&
    typeof decorationUri === 'string' &&
    toComparableUri(decorationUri) === toComparableUri(uri)
  )
}

const getProviderIds = async (applicationId: string | undefined): Promise<readonly unknown[]> => {
  const root = await ApplicationRpc.invoke(applicationId, 'Workspace.getPath')
  if (typeof root !== 'string' || !root) {
    return []
  }
  const providerIds = await ApplicationRpc.invoke(applicationId, 'ExtensionHostSourceControl.getEnabledProviderIds', getScheme(root), root)
  return Array.isArray(providerIds) ? providerIds : []
}

const queryIgnored = async (applicationId: string | undefined, uri: string): Promise<boolean> => {
  try {
    const providerIds = await getProviderIds(applicationId)
    for (const providerId of providerIds) {
      try {
        const decorations = await ApplicationRpc.invoke(applicationId, 'ExtensionHostSourceControl.getFileDecorations', providerId, [uri])
        if (Array.isArray(decorations) && decorations.some((decoration) => isIgnoredDecoration(decoration, uri))) {
          return true
        }
      } catch {
        // Providers without file decorations cannot mark files as ignored.
      }
    }
    return false
  } catch {
    // Source control is optional: without it, diagnostics are requested as usual.
    return false
  }
}

/**
Returns whether a source control provider (for example git) reports the editor's file as ignored.
The result is cached per editor and uri, so that typing does not query source control again.
*/
export const isSourceControlIgnored = (editor: any): Promise<boolean> => {
  const { applicationId, id, uri } = editor
  if (typeof uri !== 'string' || !uri) {
    return Promise.resolve(false)
  }
  const cached = cache.get(id)
  if (cached && cached.uri === uri && cached.applicationId === applicationId) {
    return cached.ignored
  }
  const ignored = queryIgnored(applicationId, uri)
  cache.set(id, { applicationId, ignored, uri })
  return ignored
}

export const clearSourceControlIgnoredState = (editorId: number): void => {
  cache.delete(editorId)
}
