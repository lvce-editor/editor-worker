import { expect, test } from '@jest/globals'
import * as GetEditorGutterVirtualDom from '../src/parts/GetEditorGutterVirtualDom/GetEditorGutterVirtualDom.ts'
import * as VirtualDomElements from '../src/parts/VirtualDomElements/VirtualDomElements.ts'

test('renders the primary cursor line number as active', () => {
  expect(GetEditorGutterVirtualDom.getEditorGutterVirtualDom([1, 2], 2)).toStrictEqual([
    { childCount: 2, className: 'GutterRows', type: VirtualDomElements.Div },
    {
      childCount: 1,
      className: 'LineNumber',
      type: VirtualDomElements.Span,
    },
    {
      childCount: 0,
      text: 1,
      type: VirtualDomElements.Text,
    },
    {
      childCount: 1,
      className: 'LineNumber LineNumberActive',
      type: VirtualDomElements.Span,
    },
    {
      childCount: 0,
      text: 2,
      type: VirtualDomElements.Text,
    },
  ])
})

test('renders a breakpoint marker', () => {
  expect(
    GetEditorGutterVirtualDom.getEditorGutterVirtualDom([
      {
        isBreakpoint: true,
        lineNumber: 2,
      },
    ]),
  ).toStrictEqual([
    { childCount: 1, className: 'GutterRows', type: VirtualDomElements.Div },
    {
      'aria-label': 'Breakpoint on line 2',
      childCount: 1,
      className: 'LineNumber LineNumberBreakpoint',
      style: 'color:var(--DebugIconBreakpointForeground,#e51400)',
      title: 'Breakpoint on line 2',
      type: VirtualDomElements.Span,
    },
    {
      childCount: 0,
      text: '●',
      type: VirtualDomElements.Text,
    },
  ])
})

test('renders an accessible clickable lightbulb', () => {
  expect(
    GetEditorGutterVirtualDom.getEditorGutterVirtualDom([
      {
        isBreakpoint: false,
        isLightBulb: true,
        lineNumber: 3,
      },
    ]),
  ).toStrictEqual([
    { childCount: 1, className: 'GutterRows', type: VirtualDomElements.Div },
    {
      'aria-label': 'Show Code Actions on line 3',
      childCount: 1,
      className: 'LineNumber LineNumberLightBulb MaskIconLightBulb',
      onClick: 35,
      role: 'button',
      title: 'Show Code Actions on line 3',
      type: VirtualDomElements.Span,
    },
    {
      childCount: 0,
      text: '',
      type: VirtualDomElements.Text,
    },
  ])
})

test('renders accessible added and modified gutter decorations', () => {
  expect(
    GetEditorGutterVirtualDom.getEditorGutterVirtualDom([
      {
        gutterDecorations: [
          { rowIndex: 1, type: 'added' },
          { rowIndex: 1, type: 'modified' },
        ],
        lineNumber: 2,
        showLineNumber: true,
      },
    ]),
  ).toStrictEqual([
    { childCount: 1, className: 'GutterRows', type: VirtualDomElements.Div },
    {
      childCount: 3,
      className: 'LineNumber',
      type: VirtualDomElements.Span,
    },
    {
      ariaLabel: 'Added line 2',
      childCount: 0,
      className: 'EditorGutterDecoration EditorGutterDecorationAdded',
      title: 'Added line 2',
      type: VirtualDomElements.Span,
    },
    {
      ariaLabel: 'Modified line 2',
      childCount: 0,
      className: 'EditorGutterDecoration EditorGutterDecorationModified',
      title: 'Modified line 2',
      type: VirtualDomElements.Span,
    },
    {
      childCount: 0,
      text: 2,
      type: VirtualDomElements.Text,
    },
  ])
})

test('renders a gutter decoration without a line number', () => {
  const dom = GetEditorGutterVirtualDom.getEditorGutterVirtualDom([
    {
      gutterDecorations: [{ rowIndex: 0, type: 'deleted' }],
      lineNumber: 1,
      showLineNumber: false,
    },
  ])

  expect(dom).toContainEqual({
    ariaLabel: 'Deleted line 1',
    childCount: 0,
    className: 'EditorGutterDecoration EditorGutterDecorationDeleted',
    title: 'Deleted line 1',
    type: VirtualDomElements.Span,
  })
  expect(dom).toContainEqual({
    childCount: 0,
    text: '',
    type: VirtualDomElements.Text,
  })
})

test('renders a command decoration as a button with its row and command index', () => {
  const gutterInfos = [
    {
      gutterDecorations: [
        { commandId: 'npmScripts.run', label: 'Run build', rowIndex: 2, type: 'command' },
        { commandId: 'npmScripts.run', label: 'Run test', rowIndex: 2, type: 'command' },
      ],
      lineNumber: 3,
      showLineNumber: true,
    },
  ]
  const dom = GetEditorGutterVirtualDom.getEditorGutterVirtualDom(gutterInfos)
  const buttons = dom.filter((node: any) => node.type === VirtualDomElements.Button)
  expect(buttons).toMatchObject([
    {
      'aria-label': 'Run build',
      childCount: 0,
      className: 'EditorGutterDecoration EditorGutterDecorationCommand',
      'data-commandIndex': '0',
      'data-rowIndex': '2',
      title: 'Run build',
      type: VirtualDomElements.Button,
    },
    {
      'aria-label': 'Run test',
      'data-commandIndex': '1',
      'data-rowIndex': '2',
    },
  ])
})

test('command decoration data keys are safe to set through dataset', () => {
  // The renderer writes data-* props via element.dataset, which throws a SyntaxError
  // for keys containing a dash followed by a lowercase letter (for example data-row-index).
  const gutterInfos = [
    {
      gutterDecorations: [{ commandId: 'npmScripts.run', label: 'Run build', rowIndex: 2, type: 'command' }],
      lineNumber: 3,
      showLineNumber: true,
    },
  ]
  const dom = GetEditorGutterVirtualDom.getEditorGutterVirtualDom(gutterInfos)
  const button = dom.find((node: any) => node.type === VirtualDomElements.Button)
  const dataKeys = Object.keys(button).filter((key) => key.startsWith('data-'))
  expect(dataKeys.length).toBeGreaterThan(0)
  for (const key of dataKeys) {
    expect(key.slice('data-'.length)).not.toMatch(/-[a-z]/)
  }
})
