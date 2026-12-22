import { expect, test } from '@jest/globals'
import { OpenerWorker, RendererWorker } from '@lvce-editor/rpc-registry'
import * as DecorationType from '../src/parts/DecorationType/DecorationType.ts'
import { handleSingleClickWithAlt } from '../src/parts/HandleSingleClickWithAlt/HandleSingleClickWithAlt.ts'

const createEditor = (target: string) => ({
  decorations: [9, 10, DecorationType.Link, 0],
  documentLinks: [{ columnIndex: 9, endColumnIndex: 19, endRowIndex: 0, rowIndex: 0, target }],
  lines: ['<a href="other.html">'],
  platform: 1,
})

test('handleSingleClickWithAlt - opens provider link target in the editor', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'Main.openUri': async () => {},
  })
  using openerRpc = OpenerWorker.registerMockRpc({})
  const editor = createEditor('/test/other.html')
  expect(await handleSingleClickWithAlt(editor, { columnIndex: 12, rowIndex: 0 })).toBe(editor)
  expect(mockRpc.invocations).toHaveLength(1)
  expect(mockRpc.invocations[0][0]).toBe('Main.openUri')
  expect(mockRpc.invocations[0][1]).toMatchObject({ focus: true, uri: '/test/other.html' })
  expect(openerRpc.invocations).toStrictEqual([])
})

test('handleSingleClickWithAlt - opens external provider link target externally', async () => {
  using mockRpc = OpenerWorker.registerMockRpc({
    'Open.openUrl': async () => {},
  })
  const editor = createEditor('https://example.com/')
  await handleSingleClickWithAlt(editor, { columnIndex: 12, rowIndex: 0 })
  expect(mockRpc.invocations).toStrictEqual([['Open.openUrl', 'https://example.com/', 1]])
})
