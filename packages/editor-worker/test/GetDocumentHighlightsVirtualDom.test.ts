import { expect, test } from '@jest/globals'
import { getDocumentHighlightsVirtualDom } from '../src/parts/GetDocumentHighlightsVirtualDom/GetDocumentHighlightsVirtualDom.ts'
import * as VirtualDomElements from '../src/parts/VirtualDomElements/VirtualDomElements.ts'

test('getDocumentHighlightsVirtualDom renders a box per highlight with a kind modifier', () => {
  expect(
    getDocumentHighlightsVirtualDom([
      { height: 20, kind: 'text', width: 24, x: 8, y: 0 },
      { height: 20, kind: 'read', width: 8, x: 0, y: 20 },
      { height: 20, kind: 'write', width: 16, x: 4, y: 40 },
    ]),
  ).toStrictEqual([
    { childCount: 0, className: 'EditorDocumentHighlight', height: 20, left: 8, top: 0, type: VirtualDomElements.Div, width: 24 },
    {
      childCount: 0,
      className: 'EditorDocumentHighlight EditorDocumentHighlightRead',
      height: 20,
      left: 0,
      top: 20,
      type: VirtualDomElements.Div,
      width: 8,
    },
    {
      childCount: 0,
      className: 'EditorDocumentHighlight EditorDocumentHighlightWrite',
      height: 20,
      left: 4,
      top: 40,
      type: VirtualDomElements.Div,
      width: 16,
    },
  ])
})

test('getDocumentHighlightsVirtualDom renders nothing without highlights', () => {
  expect(getDocumentHighlightsVirtualDom()).toStrictEqual([])
})
