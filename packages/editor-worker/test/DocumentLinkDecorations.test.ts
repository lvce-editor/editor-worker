import { expect, test } from '@jest/globals'
import * as DecorationType from '../src/parts/DecorationType/DecorationType.ts'
import { updateLinkDecorations } from '../src/parts/EditorDocumentLinks/EditorDocumentLinks.ts'
import * as LinkDetection from '../src/parts/LinkDetection/LinkDetection.ts'

const link = { columnIndex: 9, endColumnIndex: 19, endRowIndex: 0, rowIndex: 0, target: '/test/other.html' }

test('detectAllLinksAsDecorations - merges provider links with regex links sorted by offset', () => {
  const editor = {
    documentLinks: [{ ...link, endRowIndex: 1, rowIndex: 1 }],
    lines: ['https://a.com', '<a href="other.html">'],
  }
  expect(LinkDetection.detectAllLinksAsDecorations(editor)).toStrictEqual([0, 13, DecorationType.Link, 0, 23, 10, DecorationType.Link, 0])
})

test('detectAllLinksAsDecorations - provider links win over overlapping regex links', () => {
  const editor = {
    documentLinks: [{ columnIndex: 9, endColumnIndex: 28, endRowIndex: 0, rowIndex: 0, target: 'https://example.com/' }],
    lines: ['<a href="https://example.com/">'],
  }
  expect(LinkDetection.detectAllLinksAsDecorations(editor)).toStrictEqual([9, 19, DecorationType.Link, 0])
})

test('detectAllLinksAsDecorations - ignores provider links outside of the document', () => {
  const editor = {
    documentLinks: [{ ...link, endRowIndex: 3, rowIndex: 3 }],
    lines: ['abc'],
  }
  expect(LinkDetection.detectAllLinksAsDecorations(editor)).toStrictEqual([])
})

test('detectAllLinksAsDecorations - skips large files', () => {
  expect(LinkDetection.detectAllLinksAsDecorations({ documentLinks: [link], largeFile: true, lines: ['<a href="other.html">'] })).toStrictEqual([])
})

test('getDocumentLinkAtOffset - returns the provider link at the offset', () => {
  const editor = { documentLinks: [link], lines: ['<a href="other.html">'] }
  expect(LinkDetection.getDocumentLinkAtOffset(editor, 8)).toBeUndefined()
  expect(LinkDetection.getDocumentLinkAtOffset(editor, 9)).toBe(link)
  expect(LinkDetection.getDocumentLinkAtOffset(editor, 18)).toBe(link)
  expect(LinkDetection.getDocumentLinkAtOffset(editor, 19)).toBeUndefined()
})

test('updateLinkDecorations - keeps other decorations', () => {
  const editor = {
    decorations: [0, 2, 99, 0, 9, 3, DecorationType.Link, 0],
    documentLinks: [link],
    lines: ['<a href="other.html">'],
  }
  expect(updateLinkDecorations(editor)).toStrictEqual([0, 2, 99, 0, 9, 10, DecorationType.Link, 0])
})
