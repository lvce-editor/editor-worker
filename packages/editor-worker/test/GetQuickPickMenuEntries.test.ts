import { expect, test } from '@jest/globals'
import { getQuickPickMenuEntries } from '../src/parts/GetQuickPickMenuEntries/GetQuickPickMenuEntries.ts'

test('includes Toggle Breakpoint', () => {
  expect(getQuickPickMenuEntries()).toContainEqual({
    id: 'Editor.toggleBreakpoint',
    label: 'Toggle Breakpoint',
  })
})

test('includes Delete Line', () => {
  expect(getQuickPickMenuEntries()).toContainEqual({
    id: 'Editor.deleteLine',
    label: 'Delete Line',
  })
})

test('includes selected value commands', () => {
  expect(getQuickPickMenuEntries()).toStrictEqual(
    expect.arrayContaining([
      {
        id: 'Editor.incrementSelection',
        label: 'Editor: Increment Selection',
      },
      {
        id: 'Editor.decrementSelection',
        label: 'Editor: Decrement Selection',
      },
    ]),
  )
})

test('includes selection expansion commands', () => {
  expect(getQuickPickMenuEntries()).toStrictEqual(
    expect.arrayContaining([
      {
        id: 'Editor.expandSelection',
        label: 'Editor: Expand Selection',
      },
      {
        id: 'Editor.shrinkSelection',
        label: 'Editor: Shrink Selection',
      },
    ]),
  )
})

test('includes folding commands', () => {
  expect(getQuickPickMenuEntries()).toStrictEqual(
    expect.arrayContaining([
      {
        id: 'Editor.fold',
        label: 'Editor: Fold',
      },
      {
        id: 'Editor.unfold',
        label: 'Editor: Unfold',
      },
    ]),
  )
})

test('includes bracket navigation commands', () => {
  expect(getQuickPickMenuEntries()).toStrictEqual(
    expect.arrayContaining([
      {
        id: 'Editor.goToBracket',
        label: 'Go to Bracket',
      },
      {
        id: 'Editor.selectToBracket',
        label: 'Select to Bracket',
      },
    ]),
  )
})

test('includes undo commands', () => {
  expect(getQuickPickMenuEntries()).toStrictEqual(
    expect.arrayContaining([
      {
        id: 'Editor.undo',
        label: 'Undo',
      },
      {
        id: 'Editor.redo',
        label: 'Redo',
      },
      {
        id: 'Editor.cursorUndo',
        label: 'Cursor Undo',
      },
    ]),
  )
})

test('includes Toggle Minimap', () => {
  expect(getQuickPickMenuEntries()).toContainEqual({
    id: 'Editor.toggleMinimap',
    label: 'View: Toggle Minimap',
  })
})

test('includes Toggle Breadcrumbs', () => {
  expect(getQuickPickMenuEntries()).toContainEqual({
    id: 'Editor.toggleBreadcrumbs',
    label: 'View: Toggle Breadcrumbs',
  })
})

test('includes Toggle Suggest Widget', () => {
  expect(getQuickPickMenuEntries()).toContainEqual({
    id: 'Editor.toggleCompletion',
    label: 'Editor: Toggle Suggest Widget',
  })
})

test('includes Organize Imports', () => {
  expect(getQuickPickMenuEntries()).toContainEqual({
    id: 'Editor.organizeImports',
    label: 'Editor: Organize Imports',
  })
})

test('includes fold all commands', () => {
  expect(getQuickPickMenuEntries()).toStrictEqual(
    expect.arrayContaining([
      {
        id: 'Editor.foldAll',
        label: 'Editor: Fold All',
      },
      {
        id: 'Editor.unfoldAll',
        label: 'Editor: Unfold All',
      },
    ]),
  )
})

test('includes Toggle Word Wrap', () => {
  expect(getQuickPickMenuEntries()).toContainEqual({
    id: 'Editor.toggleWordWrap',
    label: 'View: Toggle Word Wrap',
  })
})
