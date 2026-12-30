import { expect, test } from '@jest/globals'
import * as SetSelections from '../src/parts/Editor/EditorSelection.ts'
import { addCursorAbove } from '../src/parts/EditorCommand/EditorCommandAddCursorAbove.ts'
import { addCursorBelow } from '../src/parts/EditorCommand/EditorCommandAddCursorBelow.ts'
import { cursorDown } from '../src/parts/EditorCommand/EditorCommandCursorDown.ts'
import { cursorEnd } from '../src/parts/EditorCommand/EditorCommandCursorEnd.ts'
import { cursorHome } from '../src/parts/EditorCommand/EditorCommandCursorHome.ts'
import { cursorPageDown } from '../src/parts/EditorCommand/EditorCommandCursorPageDown.ts'
import { cursorUp } from '../src/parts/EditorCommand/EditorCommandCursorUp.ts'
import * as EditorPosition from '../src/parts/EditorCommand/EditorCommandPosition.ts'
import { editorSelectAllRight } from '../src/parts/EditorCommand/EditorCommandSelectAllRight.ts'
import { selectDown } from '../src/parts/EditorCommand/EditorCommandSelectDown.ts'
import { selectUp } from '../src/parts/EditorCommand/EditorCommandSelectUp.ts'
import * as EditorFolding from '../src/parts/EditorFolding/EditorFolding.ts'
import * as EditorSelection from '../src/parts/EditorSelection/EditorSelection.ts'
import { getGutterInfos } from '../src/parts/GetGutterInfos/GetGutterInfos.ts'
import { getVisibleBracketMatches } from '../src/parts/GetVisibleBracketMatches/GetVisibleBracketMatches.ts'
import { getVisibleDiagnostics } from '../src/parts/GetVisibleDiagnostics/GetVisibleDiagnostics.ts'
import { getVisibleDocumentHighlights } from '../src/parts/GetVisibleDocumentHighlights/GetVisibleDocumentHighlights.ts'
import { updateDerivedState } from '../src/parts/UpdateDerivedState/UpdateDerivedState.ts'
import { preserveScrollPosition } from '../src/parts/UpdateWrapLayout/UpdateWrapLayout.ts'

// Rows: 'first', 'hello big ', 'world ', 'abcdefghij', 'klmn', '', 'last'
const lines = ['first', 'hello big world abcdefghijklmn', '', 'last']

const createEditor = (selections: readonly number[], overrides = {}): any =>
  EditorFolding.updateLayout(
    {
      charWidth: 10,
      columnWidth: 10,
      cursorWidth: 2,
      deltaX: 0,
      deltaY: 0,
      differences: [],
      focused: true,
      foldingRanges: [],
      fontFamily: 'Fira Code',
      fontSize: 15,
      fontWeight: 400,
      height: 200,
      isMonospaceFont: true,
      itemHeight: 20,
      letterSpacing: 0,
      lines,
      minimumSliderSize: 20,
      numberOfVisibleLines: 10,
      primarySelectionIndex: 0,
      rowHeight: 20,
      selections: new Uint32Array(selections),
      tabSize: 2,
      width: 116,
      wordWrap: true,
      x: 0,
      y: 0,
      ...overrides,
    },
    [],
  )

const at = (rowIndex: number, columnIndex: number): any => createEditor([rowIndex, columnIndex, rowIndex, columnIndex])

const getCursor = (command: (editor: any) => any, rowIndex: number, columnIndex: number): readonly number[] => [
  ...command(at(rowIndex, columnIndex)).selections,
]

const getRows = (state: any): readonly string[] =>
  state.textInfos.map((info: readonly string[]) => info.filter((_, index) => index % 2 === 0).join(''))

test('cursor down moves through continuation rows', () => {
  expect(getCursor(cursorDown, 0, 3)).toStrictEqual([1, 3, 1, 3])
  expect(getCursor(cursorDown, 1, 3)).toStrictEqual([1, 13, 1, 13])
  expect(getCursor(cursorDown, 1, 8)).toStrictEqual([1, 15, 1, 15])
  expect(getCursor(cursorDown, 1, 28)).toStrictEqual([2, 0, 2, 0])
  expect(getCursor(cursorDown, 3, 2)).toStrictEqual([3, 2, 3, 2])
})

test('cursor up moves through continuation rows', () => {
  expect(getCursor(cursorUp, 3, 2)).toStrictEqual([2, 0, 2, 0])
  expect(getCursor(cursorUp, 2, 0)).toStrictEqual([1, 26, 1, 26])
  expect(getCursor(cursorUp, 1, 28)).toStrictEqual([1, 18, 1, 18])
  expect(getCursor(cursorUp, 1, 3)).toStrictEqual([0, 3, 0, 3])
  expect(getCursor(cursorUp, 0, 3)).toStrictEqual([0, 0, 0, 0])
})

test('select up and down extend by visual rows', () => {
  expect(getCursor(selectDown, 1, 3)).toStrictEqual([1, 3, 1, 13])
  expect(getCursor(selectUp, 1, 13)).toStrictEqual([1, 13, 1, 3])
})

test('home moves to the start of the visual row and then to the start of the line', () => {
  expect(getCursor(cursorHome, 1, 13)).toStrictEqual([1, 10, 1, 10])
  expect(getCursor(cursorHome, 1, 10)).toStrictEqual([1, 0, 1, 0])
  expect(getCursor(cursorHome, 1, 3)).toStrictEqual([1, 0, 1, 0])
})

test('end moves to the end of the visual row and then to the end of the line', () => {
  expect(getCursor(cursorEnd, 1, 3)).toStrictEqual([1, 9, 1, 9])
  expect(getCursor(cursorEnd, 1, 9)).toStrictEqual([1, 30, 1, 30])
  expect(getCursor(cursorEnd, 1, 27)).toStrictEqual([1, 30, 1, 30])
  expect(getCursor(editorSelectAllRight, 1, 3)).toStrictEqual([1, 3, 1, 9])
})

test('page down moves by visual rows', async () => {
  const editor = createEditor([0, 1, 0, 1], { height: 40, initial: false, lifecycle: { disposed: true }, numberOfVisibleLines: 2 })
  const { selections } = await cursorPageDown(editor)
  expect([...selections]).toStrictEqual([1, 11, 1, 11])
})

test('adds cursors on adjacent visual rows', () => {
  expect(getCursor(addCursorBelow, 1, 3)).toStrictEqual([1, 3, 1, 3, 1, 13, 1, 13])
  expect(getCursor(addCursorAbove, 1, 13)).toStrictEqual([1, 3, 1, 3, 1, 13, 1, 13])
  expect(getCursor(addCursorAbove, 0, 2)).toStrictEqual([0, 2, 0, 2])
})

test('maps pointer positions on continuation rows', async () => {
  const editor = at(0, 0)
  expect(await EditorPosition.at(editor, 30, 25)).toStrictEqual({ columnIndex: 3, rowIndex: 1 })
  expect(await EditorPosition.at(editor, 30, 45)).toStrictEqual({ columnIndex: 13, rowIndex: 1 })
  expect(await EditorPosition.at(editor, 20, 85)).toStrictEqual({ columnIndex: 28, rowIndex: 1 })
  expect(await EditorPosition.at(editor, 0, 125)).toStrictEqual({ columnIndex: 0, rowIndex: 3 })
})

test('clicking after the end of a wrapped row stays in the row', async () => {
  expect(await EditorPosition.at(at(0, 0), 110, 45)).toStrictEqual({ columnIndex: 15, rowIndex: 1 })
})

test('positions widgets at continuation rows', async () => {
  const editor = at(1, 12)
  expect(EditorPosition.x(editor, 1, 12)).toBe(20)
  expect(EditorPosition.y(editor, 1, 12)).toBe(60)
  expect(await EditorPosition.getCursorX(editor, 1, 12)).toBe(20)
})

test('renders cursors and selections on each visual row', async () => {
  expect(await EditorSelection.getVisible(at(1, 12))).toStrictEqual({ cursorInfos: ['19px 40px'], selectionInfos: [] })
  expect(await EditorSelection.getVisible(createEditor([1, 6, 1, 18]))).toStrictEqual({
    cursorInfos: ['19px 60px'],
    selectionInfos: ['59px', '20px', '40px', '20px', '0px', '40px', '59px', '20px', '0px', '60px', '19px', '20px'],
  })
})

test('renders decorations on each visual row', async () => {
  const editor = at(1, 0)
  const range = { endColumnIndex: 18, endRowIndex: 1 }
  expect(await getVisibleDiagnostics(editor, [{ ...range, columnIndex: 6, rowIndex: 1, type: 'error' } as any])).toMatchObject([
    { width: 40, x: 60, y: 20 },
    { width: 60, x: 0, y: 40 },
    { width: 20, x: 0, y: 60 },
  ])
  const highlights = [{ ...range, kind: 1, startColumnIndex: 12, startRowIndex: 1 }]
  expect(await getVisibleDocumentHighlights({ ...editor, documentHighlights: highlights })).toMatchObject([
    { width: 40, x: 20, y: 40 },
    { width: 20, x: 0, y: 60 },
  ])
})

test('renders bracket matches on their visual rows', async () => {
  const editor = createEditor([0, 0, 0, 0], { lines: ['(aaaa bbbb ccc)'] })
  expect(await getVisibleBracketMatches(editor)).toMatchObject([
    { x: 0, y: 0 },
    { x: 30, y: 20 },
  ])
})

test('shows line numbers only on the first visual row', () => {
  const { visibleViewLineIndices } = at(0, 0)
  expect(getGutterInfos(0, 4, [], true, visibleViewLineIndices)).toStrictEqual([1, 2, '', '', '', 3, 4])
  expect(getGutterInfos(1, 4, [1], true, visibleViewLineIndices.slice(2), -1, [], 1)).toStrictEqual(['', '', '', 3, 4])
})

test('reveals a cursor on a continuation row', () => {
  const editor = createEditor([0, 0, 0, 0], { height: 40, numberOfVisibleLines: 2 })
  expect(SetSelections.setSelections(editor, new Uint32Array([1, 28, 1, 28]))).toMatchObject({ deltaY: 60, firstVisiblePartIndex: 2 })
})

test('keeps the first visible text in place when the width changes', () => {
  const editor = createEditor([0, 0, 0, 0], { deltaY: 110, height: 40, lines: [...lines, ...lines], numberOfVisibleLines: 2 })
  const wide = EditorFolding.updateLayout({ ...editor, width: 1000 }, editor.foldingRanges)
  expect(wide.wrapBreaks).toBeUndefined()
  // Row 2 is displayed at the top before and after
  expect(preserveScrollPosition(editor, wide)).toMatchObject({ deltaY: 50, minLineY: 2 })
})

test('wraps again after editing, resizing and toggling', async () => {
  const lifecycle = { disposed: false }
  const base = { ...at(0, 0), decorations: [], horizontalVisibleRanges: [], languageId: 'plaintext', lifecycle, textInfos: [] }
  const editor = { ...base, bracketMatchInfos: [], diagnostics: [], largeFile: false, mergeConflicts: [], minimapEnabled: false }
  const resized = await updateDerivedState(editor, { ...editor, width: 176 })
  expect(getRows(resized)).toStrictEqual(['first', 'hello big world ', 'abcdefghijklmn', '', 'last'])
  const unwrapped = await updateDerivedState(resized, { ...resized, wordWrap: false })
  expect(getRows(unwrapped)).toStrictEqual(lines)
  expect(unwrapped.wrapBreaks).toBeUndefined()
  const wrapped = await updateDerivedState(unwrapped, { ...unwrapped, width: 116, wordWrap: true })
  // The hidden-gutter inset leaves 94px for text, so words wrap after nine characters
  expect(getRows(wrapped)).toStrictEqual(['first', 'hello big ', 'world ', 'abcdefghi', 'jklmn', '', 'last'])
})
