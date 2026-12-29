import { expect, test } from '@jest/globals'
import { ExtensionManagementWorker } from '@lvce-editor/rpc-registry'
import { getEditorGutterDecorations } from '../src/parts/GetEditorGutterDecorations/GetEditorGutterDecorations.ts'

test('gets gutter decorations from extensions', async () => {
  const invocations: unknown[] = []
  using _rpc = ExtensionManagementWorker.registerMockRpc({
    'Extensions.executeProvidersByEvent': (...args: readonly unknown[]) => {
      invocations.push(args)
      return [
        [
          { rowIndex: 0, type: 'added' },
          { rowIndex: 1, type: 'modified' },
          { rowIndex: 2, type: 'deleted' },
        ],
      ]
    },
  })
  const editor = {
    languageId: 'plaintext',
    lines: ['first', 'second', 'third'],
    uri: 'file:///workspace/file.txt',
  } as any

  await expect(getEditorGutterDecorations(editor)).resolves.toStrictEqual([
    { rowIndex: 0, type: 'added' },
    { rowIndex: 1, type: 'modified' },
    { rowIndex: 2, type: 'deleted' },
  ])
  expect(invocations).toStrictEqual([
    [
      'onEditorGutterDecoration',
      'ExtensionApi.executeEditorGutterDecorationProvider',
      {
        languageId: 'plaintext',
        text: 'first\nsecond\nthird',
        uri: 'file:///workspace/file.txt',
      },
    ],
  ])
})

test('ignores invalid provider decorations', async () => {
  using _rpc = ExtensionManagementWorker.registerMockRpc({
    'Extensions.executeProvidersByEvent': () => [
      [{ rowIndex: -1, type: 'added' }, { rowIndex: 0.5, type: 'modified' }, { rowIndex: 1, type: 'warning' }, undefined],
      undefined,
    ],
  })
  const editor = {
    languageId: 'plaintext',
    lines: ['line'],
    uri: 'file:///workspace/file.txt',
  } as any

  await expect(getEditorGutterDecorations(editor)).resolves.toStrictEqual([])
})

test('returns no decorations when an optional provider fails', async () => {
  using _rpc = ExtensionManagementWorker.registerMockRpc({
    'Extensions.executeProvidersByEvent': () => {
      throw new Error('provider failed')
    },
  })
  const editor = {
    languageId: 'plaintext',
    lines: ['line'],
    uri: 'file:///workspace/file.txt',
  } as any

  await expect(getEditorGutterDecorations(editor)).resolves.toStrictEqual([])
})

test('keeps valid command decorations and drops invalid ones', async () => {
  using _rpc = ExtensionManagementWorker.registerMockRpc({
    'Extensions.executeProvidersByEvent': () => [
      [
        { args: ['build', '/workspace/app'], commandId: 'npmScripts.run', label: 'Run build', rowIndex: 3, type: 'command' },
        { commandId: 'npmScripts.run', label: 'Run test', rowIndex: 4, type: 'command' },
        { commandId: 'npmScripts.run', label: '', rowIndex: 5, type: 'command' },
        { commandId: '', label: 'Run lint', rowIndex: 6, type: 'command' },
        { args: 'build', commandId: 'npmScripts.run', label: 'Run dev', rowIndex: 7, type: 'command' },
        { rowIndex: 8, type: 'added' },
      ],
    ],
  })
  const editor = {
    languageId: 'json',
    lines: ['{}'],
    uri: 'file:///workspace/package.json',
  } as any

  await expect(getEditorGutterDecorations(editor)).resolves.toStrictEqual([
    { args: ['build', '/workspace/app'], commandId: 'npmScripts.run', label: 'Run build', rowIndex: 3, type: 'command' },
    { commandId: 'npmScripts.run', label: 'Run test', rowIndex: 4, type: 'command' },
    { rowIndex: 8, type: 'added' },
  ])
})
