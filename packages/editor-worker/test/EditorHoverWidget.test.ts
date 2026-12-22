import { expect, test } from '@jest/globals'
import * as EditorHoverWidget from '../src/parts/EditorHoverWidget/EditorHoverWidget.ts'

test('render creates hover DOM for locally loaded hover content', () => {
  const oldState = {
    commands: [],
    content: '',
    diagnostics: [],
    documentation: '',
    documentationVirtualDom: [],
    editorUid: 1,
    height: 0,
    lineInfos: [],
    uid: 2,
    width: 0,
    x: 0,
    y: 0,
  }
  const newState = {
    ...oldState,
    documentation: 'documentation',
    documentationVirtualDom: [
      { childCount: 1, type: 4 },
      { childCount: 0, text: 'documentation', type: 12 },
    ],
    height: 100,
    lineInfos: [['const', 'TokenKeyword']],
    width: 300,
    x: 20,
    y: 40,
  }

  const commands = EditorHoverWidget.render({
    id: 1,
    newState,
    oldState,
  })

  expect(commands[0]).toStrictEqual(['Viewlet.registerEventListeners', 2, expect.any(Array)])
  expect(commands[1]).toStrictEqual(['Viewlet.setDom2', 2, expect.any(Array)])
  expect(commands[2]).toStrictEqual(['Viewlet.setBounds', 2, 20, 40, 300, 100])
  expect(commands[3]).toStrictEqual(['Viewlet.setUid', 2, 1])
})
