import { beforeEach, expect, jest, test } from '@jest/globals'

const execute = jest.fn<(...args: readonly any[]) => Promise<any>>()

jest.unstable_mockModule('../src/parts/ExtensionManagementEditor/ExtensionManagementEditor.ts', () => ({
  execute,
}))

const { fold } = await import('../src/parts/EditorCommand/EditorCommandFold.ts')
const { foldAll } = await import('../src/parts/EditorCommand/EditorCommandFoldAll.ts')
const { unfold } = await import('../src/parts/EditorCommand/EditorCommandUnfold.ts')
const { unfoldAll } = await import('../src/parts/EditorCommand/EditorCommandUnfoldAll.ts')

const createEditor = (overrides: any = {}) => ({
  deltaY: 0,
  finalDeltaY: 0,
  foldingRanges: [],
  height: 100,
  itemHeight: 20,
  lines: ['function run() {', '  first()', '  second()', '}', 'after()'],
  minimumSliderSize: 20,
  numberOfVisibleLines: 5,
  primarySelectionIndex: 0,
  rowHeight: 20,
  selections: new Uint32Array([1, 2, 1, 2]),
  ...overrides,
})

const markdownLines = ['# Title', 'intro', '## Section', 'body', 'more', '# Other', 'tail']

beforeEach(() => {
  execute.mockReset()
  execute.mockResolvedValue([])
})

test('folds and unfolds the current brace range without changing document lines', async () => {
  const editor = createEditor()
  const folded = await fold(editor)
  expect(folded).toMatchObject({
    foldingRanges: [{ end: 3, start: 0 }],
    lines: editor.lines,
    selections: new Uint32Array([0, 2, 0, 2]),
    visibleLineIndices: [0, 4],
  })
  expect(unfold(folded)).toMatchObject({
    foldingRanges: [],
    lines: editor.lines,
    visibleLineIndices: [0, 1, 2, 3, 4],
  })
})

test('preserves selections outside the folded range', async () => {
  const editor = createEditor({ selections: new Uint32Array([1, 2, 1, 2, 4, 1, 4, 1]) })
  expect(await fold(editor)).toMatchObject({
    selections: new Uint32Array([0, 2, 0, 2, 4, 1, 4, 1]),
  })
})

test('requests folding ranges from extension providers', async () => {
  const editor = createEditor({ lines: markdownLines, selections: new Uint32Array([3, 0, 3, 0]) })
  execute.mockResolvedValue([
    { end: 4, kind: 'region', start: 0 },
    { end: 4, start: 2 },
    { end: 6, start: 5 },
  ])
  const folded = await fold(editor)
  expect(execute).toHaveBeenCalledWith({
    args: [],
    editor,
    kind: 'folding range',
    method: 'provideFoldingRanges',
    noProviderFoundResult: [],
  })
  expect(folded).toMatchObject({
    foldingRanges: [{ end: 4, start: 2 }],
    selections: new Uint32Array([2, 0, 2, 0]),
    visibleLineIndices: [0, 1, 2, 5, 6],
  })
})

test('ignores invalid provider ranges and clamps ranges to the document', async () => {
  const editor = createEditor({ lines: markdownLines, selections: new Uint32Array([6, 0, 6, 0]) })
  execute.mockResolvedValue([null, { end: 'x', start: 0 }, { end: 2, start: 2 }, { end: 1.5, start: 0 }, { end: 100, start: 5 }])
  expect(await fold(editor)).toMatchObject({
    foldingRanges: [{ end: 6, start: 5 }],
  })
})

test('falls back to brace ranges when the provider fails', async () => {
  execute.mockRejectedValue(new Error('No folding range provider found'))
  expect(await fold(createEditor())).toMatchObject({
    foldingRanges: [{ end: 3, start: 0 }],
  })
})

test('falls back to brace ranges for invalid provider results', async () => {
  execute.mockResolvedValue({ end: 3, start: 0 })
  expect(await fold(createEditor())).toMatchObject({
    foldingRanges: [{ end: 3, start: 0 }],
  })
})

test('returns the same editor when no range contains the cursor', async () => {
  const editor = createEditor({ selections: new Uint32Array([4, 0, 4, 0]) })
  expect(await fold(editor)).toBe(editor)
})

test('folds all outermost provider ranges and unfolds all', async () => {
  const editor = createEditor({ height: 200, lines: markdownLines, numberOfVisibleLines: 10, selections: new Uint32Array([3, 1, 3, 1]) })
  execute.mockResolvedValue([
    { end: 4, start: 2 },
    { end: 4, start: 0 },
    { end: 6, start: 5 },
  ])
  const folded = await foldAll(editor)
  expect(folded).toMatchObject({
    foldingRanges: [
      { end: 4, start: 0 },
      { end: 6, start: 5 },
    ],
    selections: new Uint32Array([0, 1, 0, 1]),
    visibleLineIndices: [0, 5],
  })
  expect(unfoldAll(folded)).toMatchObject({
    foldingRanges: [],
    visibleLineIndices: [0, 1, 2, 3, 4, 5, 6],
  })
})

test('folds all brace ranges without a provider', async () => {
  const editor = createEditor({ lines: ['a {', '  b {', '  }', '}', 'c {', '}'], selections: new Uint32Array([5, 0, 5, 0]) })
  expect(await foldAll(editor)).toMatchObject({
    foldingRanges: [
      { end: 3, start: 0 },
      { end: 5, start: 4 },
    ],
    selections: new Uint32Array([4, 0, 4, 0]),
    visibleLineIndices: [0, 4],
  })
})

test('fold all and unfold all keep the editor when there is nothing to change', async () => {
  const editor = createEditor({ lines: ['a', 'b'] })
  expect(await foldAll(editor)).toBe(editor)
  expect(unfoldAll(editor)).toBe(editor)
})
