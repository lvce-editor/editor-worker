import { expect, test } from '@jest/globals'
import * as GetEditorLayersVirtualDom from '../src/parts/GetEditorLayersVirtualDom/GetEditorLayersVirtualDom.ts'
import * as VirtualDomElements from '../src/parts/VirtualDomElements/VirtualDomElements.ts'

test('getEditorLayersVirtualDom', () => {
  const dom = GetEditorLayersVirtualDom.getEditorLayersVirtualDom([1, 2, 3, 4], [['x', 'Token X']], [0], {
    cursorInfos: ['1px 2px'],
    diagnostics: [{ height: 10, type: 'error', width: 20, x: 3, y: 4 }],
    highlightedLine: -1,
    lineNumbers: true,
  })

  expect(dom[0]).toStrictEqual({
    childCount: 4,
    className: 'EditorLayers',
    type: VirtualDomElements.Div,
  })
})
