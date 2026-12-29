import { afterEach, expect, test } from '@jest/globals'
import { ExtensionManagementWorker } from '@lvce-editor/rpc-registry'
import * as EditorStates from '../src/parts/EditorStates/EditorStates.ts'
import { getProblems } from '../src/parts/GetProblems/GetProblems.ts'

afterEach(() => {
  for (const key of EditorStates.getKeys()) {
    EditorStates.dispose(Number(key))
  }
})

test('getProblems returns cached diagnostics and preserves fractional editor ids', async () => {
  const editorId = 0.123456
  const diagnostics = [
    {
      message: 'cached problem',
      uri: '/test.js',
    },
  ]
  const editor = {
    diagnostics,
    id: editorId,
    languageId: 'javascript',
    lines: ['const value = 1'],
    uid: editorId,
    uri: '/test.js',
  }
  EditorStates.set(editorId, editor as any, editor as any)
  using mockRpc = ExtensionManagementWorker.registerMockRpc({
    'Extensions.executeDiagnosticProvider': () => [{ message: 'new problem' }],
  })

  await expect(getProblems()).resolves.toStrictEqual([{ editorUri: '/test.js', message: 'cached problem', uri: '/test.js' }])
  expect(mockRpc.invocations).toStrictEqual([])
})

test('getProblems adds the editor uri to diagnostics that omit it', async () => {
  const diagnostics = [
    {
      message: 'language server problem',
    },
  ]
  const editor = {
    diagnostics,
    id: 1,
    languageId: 'elm',
    lines: ['text missingValue'],
    uri: '/src/Main.elm',
  }
  EditorStates.set(1, editor as any, editor as any)

  await expect(getProblems()).resolves.toStrictEqual([
    {
      editorUri: '/src/Main.elm',
      message: 'language server problem',
      uri: '/src/Main.elm',
    },
  ])
})

test('getProblems ignores open editors without diagnostics', async () => {
  const javascriptEditor = {
    diagnostics: [{ message: 'javascript problem', uri: '/test.js' }],
    id: 1,
    languageId: 'javascript',
    lines: ["let x = ''", 'x++'],
    uri: '/test.js',
  }
  const settingsEditor = {
    diagnostics: [],
    id: 2,
    languageId: 'json',
    lines: ['{}'],
    uri: 'app://settings.json',
  }
  EditorStates.set(1, javascriptEditor as any, javascriptEditor as any)
  EditorStates.set(2, settingsEditor as any, settingsEditor as any)

  await expect(getProblems()).resolves.toStrictEqual([{ editorUri: '/test.js', message: 'javascript problem', uri: '/test.js' }])
})

test('getProblems reports the owning editor uri and preserves an explicit diagnostic uri', async () => {
  const editor = {
    diagnostics: [{ message: 'eslint configuration error', uri: '/eslint.config.js' }],
    id: 3,
    languageId: 'typescript',
    lines: ['const value = 1'],
    uri: '/src/main.ts',
  }
  EditorStates.set(3, editor as any, editor as any)

  await expect(getProblems()).resolves.toStrictEqual([
    {
      editorUri: '/src/main.ts',
      message: 'eslint configuration error',
      uri: '/eslint.config.js',
    },
  ])
})

test('getProblems ignores editor entries without a readable state', async () => {
  const editor = {
    diagnostics: [{ message: 'stale problem', uri: '/stale.js' }],
    id: undefined,
    languageId: 'javascript',
    lines: [''],
    uri: '/stale.js',
  }
  EditorStates.set(undefined as any, editor as any, editor as any)

  try {
    await expect(getProblems()).resolves.toStrictEqual([])
  } finally {
    EditorStates.dispose(undefined as any)
  }
})
