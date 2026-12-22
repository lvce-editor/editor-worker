import { expect, test } from '@jest/globals'
import { ExtensionManagementWorker } from '@lvce-editor/rpc-registry'
import { getDocumentHighlights, toDocumentHighlights } from '../src/parts/GetDocumentHighlights/GetDocumentHighlights.ts'

test('toDocumentHighlights converts document offsets to positions', () => {
  const lines = ['<div>', '  a', '</div>']

  expect(
    toDocumentHighlights(lines, [
      { endOffset: 4, startOffset: 1 },
      { endOffset: 15, kind: 'write', startOffset: 12 },
      { endOffset: 8, kind: 'read', startOffset: 3 },
    ]),
  ).toStrictEqual([
    { endColumnIndex: 4, endRowIndex: 0, kind: 'text', startColumnIndex: 1, startRowIndex: 0 },
    { endColumnIndex: 5, endRowIndex: 2, kind: 'write', startColumnIndex: 2, startRowIndex: 2 },
    { endColumnIndex: 2, endRowIndex: 1, kind: 'read', startColumnIndex: 3, startRowIndex: 0 },
  ])
})

test('toDocumentHighlights ignores invalid and empty ranges', () => {
  const lines = ['abc']

  expect(
    toDocumentHighlights(lines, [
      null,
      { endOffset: 2, startOffset: 2 },
      { endOffset: 4, startOffset: 0 },
      { endOffset: 1, startOffset: -1 },
      { endOffset: '2', startOffset: 0 },
      { endOffset: 3, kind: 'unknown', startOffset: 2 },
    ]),
  ).toStrictEqual([{ endColumnIndex: 3, endRowIndex: 0, kind: 'text', startColumnIndex: 2, startRowIndex: 0 }])
  expect(toDocumentHighlights(lines, undefined)).toStrictEqual([])
  expect(toDocumentHighlights(lines, { startOffset: 0 })).toStrictEqual([])
})

test('getDocumentHighlights calls the document highlight provider with the cursor offset', async () => {
  using rpc = ExtensionManagementWorker.registerMockRpc({
    'Extensions.executeLanguageProvider': () => ({ found: true, result: [{ endOffset: 4, startOffset: 1 }] }),
  })
  const editor = { id: 1, languageId: 'html', lines: ['<div></div>'], uri: '/test.html' } as any

  await expect(getDocumentHighlights(editor, 2)).resolves.toStrictEqual([
    { endColumnIndex: 4, endRowIndex: 0, kind: 'text', startColumnIndex: 1, startRowIndex: 0 },
  ])
  expect(rpc.invocations).toStrictEqual([
    [
      'Extensions.executeLanguageProvider',
      'document highlight',
      'provideDocumentHighlights',
      { documentId: 1, languageId: 'html', text: '<div></div>', uri: '/test.html' },
      2,
    ],
  ])
})

test('getDocumentHighlights returns no highlights when no provider is found', async () => {
  using _rpc = ExtensionManagementWorker.registerMockRpc({
    'Extensions.executeLanguageProvider': () => ({ found: false }),
  })
  const editor = { id: 1, languageId: 'html', lines: ['<div></div>'], uri: '/test.html' } as any

  await expect(getDocumentHighlights(editor, 2)).resolves.toStrictEqual([])
})

test('getDocumentHighlights ignores provider errors', async () => {
  using _rpc = ExtensionManagementWorker.registerMockRpc({
    'Extensions.executeLanguageProvider': () => {
      throw new Error('No document highlight provider found')
    },
  })
  const editor = { id: 1, languageId: 'html', lines: ['<div></div>'], uri: '/test.html' } as any

  await expect(getDocumentHighlights(editor, 2)).resolves.toStrictEqual([])
})

test('getDocumentHighlights skips large files', async () => {
  using rpc = ExtensionManagementWorker.registerMockRpc({
    'Extensions.executeLanguageProvider': () => ({ found: true, result: [{ endOffset: 4, startOffset: 1 }] }),
  })
  const editor = { id: 1, languageId: 'html', largeFile: true, lines: ['<div></div>'], uri: '/test.html' } as any

  await expect(getDocumentHighlights(editor, 2)).resolves.toStrictEqual([])
  expect(rpc.invocations).toStrictEqual([])
})
