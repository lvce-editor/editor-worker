import { expect, test } from '@jest/globals'
import { ExtensionManagementWorker } from '@lvce-editor/rpc-registry'
import { getDocumentLinks, toDocumentLinks } from '../src/parts/GetDocumentLinks/GetDocumentLinks.ts'

const editor = {
  id: 1,
  languageId: 'html',
  lines: ['<a href="other.html">', '<script src="app.js"></script>'],
  uid: 1,
  uri: '/test/index.html',
}

test('toDocumentLinks - converts offsets to positions', () => {
  expect(
    toDocumentLinks(editor.lines, [
      { endOffset: 50, startOffset: 44, target: '/test/app.js' },
      { endOffset: 19, startOffset: 9, target: '/test/other.html', tooltip: 'Open file' },
    ]),
  ).toStrictEqual([
    { columnIndex: 9, endColumnIndex: 19, endRowIndex: 0, rowIndex: 0, target: '/test/other.html', tooltip: 'Open file' },
    { columnIndex: 22, endColumnIndex: 28, endRowIndex: 1, rowIndex: 1, target: '/test/app.js' },
  ])
})

test('toDocumentLinks - supports links spanning lines and ending at the document end', () => {
  expect(toDocumentLinks(['ab', 'cd'], [{ endOffset: 5, startOffset: 1, target: '/x' }])).toStrictEqual([
    { columnIndex: 1, endColumnIndex: 2, endRowIndex: 1, rowIndex: 0, target: '/x' },
  ])
})

test('toDocumentLinks - ignores invalid links', () => {
  expect(
    toDocumentLinks(
      ['abc'],
      [
        null,
        { endOffset: 2, startOffset: 2, target: '/x' },
        { endOffset: 4, startOffset: 0, target: '/x' },
        { endOffset: 2, startOffset: -1, target: '/x' },
        { endOffset: 2, startOffset: 0, target: '' },
        { endOffset: 2, startOffset: 0 },
        { endOffset: 1.5, startOffset: 0, target: '/x' },
      ],
    ),
  ).toStrictEqual([])
  expect(toDocumentLinks(['abc'], undefined)).toStrictEqual([])
})

test('getDocumentLinks - requests document links from extensions', async () => {
  using mockRpc = ExtensionManagementWorker.registerMockRpc({
    'Extensions.executeLanguageProvider': async () => ({
      found: true,
      result: [{ endOffset: 19, startOffset: 9, target: '/test/other.html' }],
    }),
  })
  expect(await getDocumentLinks(editor)).toStrictEqual([
    { columnIndex: 9, endColumnIndex: 19, endRowIndex: 0, rowIndex: 0, target: '/test/other.html' },
  ])
  expect(mockRpc.invocations).toStrictEqual([
    [
      'Extensions.executeLanguageProvider',
      'document link',
      'provideDocumentLinks',
      { documentId: 1, languageId: 'html', text: editor.lines.join('\n'), uri: '/test/index.html' },
    ],
  ])
})

test('getDocumentLinks - returns no links when the provider fails', async () => {
  using _mockRpc = ExtensionManagementWorker.registerMockRpc({
    'Extensions.executeLanguageProvider': async () => {
      throw new Error('No document link provider found for html')
    },
  })
  expect(await getDocumentLinks(editor)).toStrictEqual([])
})

test('getDocumentLinks - skips large files', async () => {
  using mockRpc = ExtensionManagementWorker.registerMockRpc({})
  expect(await getDocumentLinks({ ...editor, largeFile: true })).toStrictEqual([])
  expect(mockRpc.invocations).toStrictEqual([])
})
