import { afterEach, expect, test } from '@jest/globals'
import { RendererWorker } from '@lvce-editor/rpc-registry'
import { clearSourceControlIgnoredState, isSourceControlIgnored } from '../src/parts/IsSourceControlIgnored/IsSourceControlIgnored.ts'

afterEach(() => {
  clearSourceControlIgnoredState(1)
})

const registerSourceControl = (decorations: Record<string, readonly unknown[]>, root = '/repo'): any => {
  return RendererWorker.registerMockRpc({
    'ExtensionHostSourceControl.getEnabledProviderIds': async () => Object.keys(decorations),
    'ExtensionHostSourceControl.getFileDecorations': async (providerId: string) => decorations[providerId],
    'Workspace.getPath': async () => root,
  })
}

test('isSourceControlIgnored matches file uris against path decorations', async () => {
  using _rpc = registerSourceControl({ git: [{ decoration: 'ignore', uri: '/repo/dist/main.js' }] })
  expect(await isSourceControlIgnored({ id: 1, uri: 'file:///repo/dist/main.js' })).toBe(true)
})

test('isSourceControlIgnored accepts ignored decorations from any enabled provider', async () => {
  using _rpc = registerSourceControl({
    first: [{ decoration: 'modified', uri: '/repo/dist/main.js' }],
    second: [{ decoration: 'ignored', uri: '/repo/dist/main.js' }],
  })
  expect(await isSourceControlIgnored({ id: 1, uri: '/repo/dist/main.js' })).toBe(true)
})

test('isSourceControlIgnored ignores decorations of other files and invalid results', async () => {
  using _rpc = registerSourceControl({
    first: [{ decoration: 'ignore', uri: '/repo/dist/other.js' }, null, { decoration: 'ignore' }],
    second: 'invalid' as any,
  })
  expect(await isSourceControlIgnored({ id: 1, uri: '/repo/dist/main.js' })).toBe(false)
})

test('isSourceControlIgnored passes the workspace scheme to source control', async () => {
  using rpc = registerSourceControl({}, 'memfs:///workspace')
  expect(await isSourceControlIgnored({ id: 1, uri: 'memfs:///workspace/main.js' })).toBe(false)
  expect(rpc.invocations).toStrictEqual([['Workspace.getPath'], ['ExtensionHostSourceControl.getEnabledProviderIds', 'memfs', 'memfs:///workspace']])
})

test('isSourceControlIgnored skips source control without a workspace', async () => {
  using rpc = registerSourceControl({ git: [] }, '')
  expect(await isSourceControlIgnored({ id: 1, uri: '/untitled.js' })).toBe(false)
  expect(rpc.invocations).toStrictEqual([['Workspace.getPath']])
})

test('isSourceControlIgnored caches results until the editor uri changes', async () => {
  using rpc = registerSourceControl({ git: [{ decoration: 'ignore', uri: '/repo/dist/main.js' }] })
  expect(await isSourceControlIgnored({ id: 1, uri: '/repo/dist/main.js' })).toBe(true)
  expect(await isSourceControlIgnored({ id: 1, uri: '/repo/dist/main.js' })).toBe(true)
  expect(rpc.invocations).toHaveLength(3)
  expect(await isSourceControlIgnored({ id: 1, uri: '/repo/src/main.ts' })).toBe(false)
  expect(rpc.invocations).toHaveLength(6)
})
