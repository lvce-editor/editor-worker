import { expect, test } from '@jest/globals'

const EditorStates = await import('../src/parts/EditorStates/EditorStates.ts')
const GetDocumentInfo = await import('../src/parts/GetDocumentInfo/GetDocumentInfo.ts')
const GetText = await import('../src/parts/GetText/GetText.ts')

const createEditor = (uid: number) => ({
  deltaY: 0,
  finalDeltaY: 0,
  height: 100,
  itemHeight: 20,
  languageId: 'typescript',
  lifecycle: {},
  lineCache: [],
  lines: ['const a = 1', '', 'export default a'],
  maxLineY: 2,
  minLineY: 0,
  numberOfVisibleLines: 5,
  scrollBarHeight: 10,
  selections: new Uint32Array([0, 0, 0, 0]),
  uid,
  uri: `memfs:///document-info-${uid}.ts`,
})

test('getDocumentInfo returns uri, languageId and joined text', () => {
  const editorUid = 41
  const editor = createEditor(editorUid)
  EditorStates.set(editorUid, editor as any, editor as any)

  expect(GetDocumentInfo.getDocumentInfo(editorUid)).toStrictEqual({
    languageId: 'typescript',
    text: 'const a = 1\n\nexport default a',
    uri: 'memfs:///document-info-41.ts',
  })
})

test('getDocumentInfo text matches getText', () => {
  const editorUid = 42
  const editor = createEditor(editorUid)
  EditorStates.set(editorUid, editor as any, editor as any)

  expect(GetDocumentInfo.getDocumentInfo(editorUid).text).toBe(GetText.getText(editorUid))
})

test('getDocumentInfo throws for unknown editor', () => {
  expect(() => GetDocumentInfo.getDocumentInfo(987_654)).toThrow('editor 987654 not found')
})
