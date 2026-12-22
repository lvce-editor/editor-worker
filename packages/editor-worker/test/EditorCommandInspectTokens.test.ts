import { beforeEach, expect, jest, test } from '@jest/globals'

const getTokensViewport2 = jest.fn<(...args: any[]) => Promise<any>>()
const editorShowMessage = jest.fn<(...args: any[]) => Promise<any>>(async (editor: any) => ({ ...editor, shown: true }))

jest.unstable_mockModule('../src/parts/GetTokensViewport2/GetTokensViewport2.ts', () => ({
  getTokensViewport2,
}))

jest.unstable_mockModule('../src/parts/EditorCommand/EditorCommandShowMessage.ts', () => ({
  editorShowMessage,
}))

jest.unstable_mockModule('../src/parts/TokenMaps/TokenMaps.ts', () => ({
  get: () => ({
    1: 'Keyword',
    2: 'Whitespace',
    3: 'Identifier',
  }),
}))

const EditorCommandInspectTokens = await import('../src/parts/EditorCommand/EditorCommandInspectTokens.ts')

beforeEach(() => {
  getTokensViewport2.mockClear()
  editorShowMessage.mockClear()
})

const createEditor = (lines: string[], selections: number[]) => ({
  embeddedResults: [],
  languageId: 'javascript',
  lines,
  primarySelectionIndex: 0,
  selections: new Uint32Array(selections),
  widgets: [],
})

test('shows the name, text and columns of the token under the primary cursor', async () => {
  const editor = createEditor(['const x'], [0, 2, 0, 2])
  getTokensViewport2.mockResolvedValueOnce({
    embeddedResults: [],
    tokenizersToLoad: [],
    tokens: [{ tokens: [1, 5, 2, 1, 3, 1] }],
  })

  const result = await EditorCommandInspectTokens.inspectTokens(editor)

  expect(getTokensViewport2).toHaveBeenCalledWith(editor, 0, 1, false)
  expect(editorShowMessage).toHaveBeenCalledWith(editor, 0, 2, 'Keyword: "const" (columns 0-5, javascript)', false)
  expect(result).toStrictEqual({ ...editor, shown: true })
})

test('uses the primary selection when several selections exist', async () => {
  const editor = { ...createEditor(['a', 'const x'], [0, 0, 0, 0, 1, 6, 1, 6]), primarySelectionIndex: 4 }
  getTokensViewport2.mockResolvedValueOnce({
    embeddedResults: [],
    tokenizersToLoad: [],
    tokens: [{ tokens: [1, 5, 2, 1, 3, 1] }],
  })

  await EditorCommandInspectTokens.inspectTokens(editor)

  expect(getTokensViewport2).toHaveBeenCalledWith(editor, 1, 2, false)
  expect(editorShowMessage).toHaveBeenCalledWith(editor, 1, 6, 'Identifier: "x" (columns 6-7, javascript)', false)
})

test('an empty line shows a fallback message without tokenizing', async () => {
  const editor = createEditor([''], [0, 0, 0, 0])

  await EditorCommandInspectTokens.inspectTokens(editor)

  expect(getTokensViewport2).not.toHaveBeenCalled()
  expect(editorShowMessage).toHaveBeenCalledWith(editor, 0, 0, 'No token at cursor', false)
})

test('an embedded result covering the whole line uses its own token map', async () => {
  const editor = createEditor(['x'], [0, 1, 0, 1])
  getTokensViewport2.mockResolvedValueOnce({
    embeddedResults: [
      {
        isFull: true,
        result: { tokens: [7, 1] },
        TokenMap: { 7: 'EmbeddedName' },
      },
    ],
    tokenizersToLoad: [],
    tokens: [{ embeddedResultIndex: 0, tokens: [1, 1] }],
  })

  await EditorCommandInspectTokens.inspectTokens(editor)

  expect(editorShowMessage).toHaveBeenCalledWith(editor, 0, 1, 'EmbeddedName: "x" (columns 0-1, javascript)', false)
})
