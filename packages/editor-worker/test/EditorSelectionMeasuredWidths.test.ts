import { beforeEach, expect, jest, test } from '@jest/globals'

const invoke = jest.fn<(method: string, text: string | readonly string[], ...options: readonly unknown[]) => Promise<number | readonly number[]>>()
jest.unstable_mockModule('@lvce-editor/rpc-registry', () => ({
  TextMeasurementWorker: {
    measureTextWidth: (text: string, ...options: readonly unknown[]) => invoke('TextMeasurement.measureTextWidth', text, ...options),
    measureTextWidths: (texts: readonly string[], ...options: readonly unknown[]) => invoke('TextMeasurement.measureTextWidths', texts, ...options),
  },
}))

const { getVisible } = await import('../src/parts/EditorSelection/EditorSelection.ts')
const { updateHorizontalLayout } = await import('../src/parts/UpdateHorizontalLayout/UpdateHorizontalLayout.ts')

const createEditor = (line = 'hello'): any => ({
  charWidth: 3,
  cursorWidth: 2,
  deltaX: 0,
  deltaY: 0,
  focused: true,
  fontFamily: 'proportional',
  fontSize: 14,
  fontWeight: 400,
  isMonospaceFont: false,
  itemHeight: 20,
  letterSpacing: 0,
  lifecycle: { disposed: false },
  lines: [line],
  maxLineY: 1,
  minLineY: 0,
  rowHeight: 20,
  selections: new Uint32Array([0, line.length, 0, line.length]),
  tabSize: 4,
  visibleLineIndices: [0],
  width: 100,
})

beforeEach(() => {
  invoke.mockReset()
  invoke.mockImplementation(async (_method, text) => (typeof text === 'string' ? text.length * 3 : text.map((item) => item.length * 3)))
})

test.each(['hello', '\t👩‍💻é', ''])('reuses the layout measurement at the end of %p', async (line) => {
  const editor = await updateHorizontalLayout(createEditor(line))
  invoke.mockClear()
  const result = await getVisible(editor)
  const normalizedWidth = line.replaceAll('\t', () => ' '.repeat(4)).length * 3
  expect(result.cursorInfos).toStrictEqual([line ? `${normalizedWidth - 1}px 0px` : '0px 0px'])
  expect(invoke).not.toHaveBeenCalled()
})

test('measures a partial line instead of using its full width', async () => {
  const editor = await updateHorizontalLayout(createEditor())
  invoke.mockClear()
  expect((await getVisible({ ...editor, selections: new Uint32Array([0, 2, 0, 2]) })).cursorInfos).toStrictEqual(['5px 0px'])
  expect(invoke).toHaveBeenCalledWith('TextMeasurement.measureTextWidth', 'he', 400, 14, 'proportional', 0, false, 3)
})

test('does not measure unused full-line widths for an uncached single-line selection', async () => {
  const editor = { ...createEditor(), selections: new Uint32Array([0, 1, 0, 3]) }

  await getVisible(editor)

  expect(invoke).toHaveBeenCalledTimes(2)
  expect(invoke).toHaveBeenCalledWith('TextMeasurement.measureTextWidth', 'hel', 400, 14, 'proportional', 0, false, 3)
  expect(invoke).toHaveBeenCalledWith('TextMeasurement.measureTextWidth', 'h', 400, 14, 'proportional', 0, false, 3)
})

test('batches uncached full-line widths for a multi-line selection', async () => {
  const editor = {
    ...createEditor(),
    lines: ['start', '\t👩‍💻', 'end!!'],
    maxLineY: 3,
    selections: new Uint32Array([0, 0, 2, 5]),
    visibleLineIndices: [0, 1, 2],
  }

  const result = await getVisible(editor)

  expect(invoke).toHaveBeenCalledTimes(1)
  expect(invoke).toHaveBeenCalledWith('TextMeasurement.measureTextWidths', ['start', 'end!!', '    👩‍💻'], 400, 14, 'proportional', 0, false, 3)
  expect(result.cursorInfos).toStrictEqual(['14px 40px'])
})

test('preserves fractional horizontal scrolling and viewport clipping', async () => {
  const editor = await updateHorizontalLayout(createEditor('hello world'))
  invoke.mockClear()
  expect((await getVisible({ ...editor, deltaX: 4.5, width: 20 })).cursorInfos).toStrictEqual(['20px 0px'])
  expect((await getVisible({ ...editor, deltaX: 14.5, width: 20 })).cursorInfos).toStrictEqual(['17.5px 0px'])
  expect(invoke).not.toHaveBeenCalled()
})

test.each([
  { fontFamily: 'other' },
  { fontSize: 20 },
  { fontWeight: 700 },
  { letterSpacing: 1 },
  { charWidth: 4, isMonospaceFont: true },
  { tabSize: 8 },
  { lifecycle: { disposed: false } },
  { lifecycle: { disposed: true } },
  { lines: ['longer'], selections: new Uint32Array([0, 6, 0, 6]) },
])('does not reuse stale measurements after %p', async (change) => {
  const editor = await updateHorizontalLayout(createEditor())
  invoke.mockClear()
  const changed = { ...editor, ...change }
  const expectedWidth = changed.isMonospaceFont ? 20 : changed.lines[0].length * 3
  expect((await getVisible(changed)).cursorInfos).toStrictEqual([`${expectedWidth - 1}px 0px`])
  expect(invoke).toHaveBeenCalledTimes(changed.isMonospaceFont ? 0 : 1)
})

test('remeasures an edited line once and uses its new width for the cursor', async () => {
  const editor = await updateHorizontalLayout(createEditor())
  invoke.mockClear()
  const changed = await updateHorizontalLayout({ ...editor, lines: ['longer'], selections: new Uint32Array([0, 6, 0, 6]) })
  expect((await getVisible(changed)).cursorInfos).toStrictEqual(['17px 0px'])
  expect(invoke).toHaveBeenCalledTimes(1)
})
