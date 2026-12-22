import { expect, test } from '@jest/globals'
import * as DomEventListenerFunctions from '../src/parts/DomEventListenerFunctions/DomEventListenerFunctions.ts'
import * as GetEditorVirtualDom from '../src/parts/GetEditorVirtualDom/GetEditorVirtualDom.ts'
import * as VirtualDomElements from '../src/parts/VirtualDomElements/VirtualDomElements.ts'
import { text } from '../src/parts/VirtualDomHelpers/VirtualDomHelpers.ts'

test('getEditorVirtualDom marks selections as unfocused', () => {
  const dom = GetEditorVirtualDom.getEditorVirtualDom({
    differences: [],
    focused: false,
    lineNumbers: false,
    selectionInfos: [1, 2, 3, 4],
    textInfos: [],
    uid: 42,
  })

  expect(dom).toContainEqual({
    childCount: 0,
    className: 'EditorSelection SelectionUnfocused',
    height: 4,
    left: 1,
    top: 2,
    type: VirtualDomElements.Div,
    width: 3,
  })
})

test('getEditorVirtualDom does not render cursors when unfocused', () => {
  const dom = GetEditorVirtualDom.getEditorVirtualDom({
    cursorInfos: ['1px 2px'],
    differences: [],
    focused: false,
    lineNumbers: false,
    textInfos: [],
    uid: 42,
  })

  expect(dom).not.toContainEqual(expect.objectContaining({ className: 'EditorCursor' }))
})

test('getEditorVirtualDom', () => {
  const dom = GetEditorVirtualDom.getEditorVirtualDom({
    cursorInfos: ['144.962px 180px'],
    deltaY: 40,
    diagnostics: [
      {
        height: 16,
        type: 'error',
        width: 12,
        x: 4,
        y: 6,
      },
    ],
    differences: [0],
    finalDeltaY: 80,
    gutterInfos: [1],
    height: 40,
    scrollBarDiagnostics: [{ height: 3, top: 6, type: 'error' }],
    scrollBarHeight: 24,
    scrollBarWidth: 24,
    selectionInfos: [1, 2, 3, 4],
    textInfos: [['#', 'Token Comment']],
    uid: 42,
  })

  expect(dom).toStrictEqual([
    {
      childCount: 2,
      className: 'Viewlet Editor',
      'data-uid': 42,
      onContextMenu: DomEventListenerFunctions.HandleContextMenu,
      onMouseOut: DomEventListenerFunctions.HandleMouseOut,
      onMouseOver: DomEventListenerFunctions.HandleMouseOver,
      role: 'code',
      type: VirtualDomElements.Div,
    },
    {
      childCount: 1,
      className: 'Gutter',
      type: VirtualDomElements.Div,
    },
    { childCount: 1, className: 'GutterRows', type: VirtualDomElements.Div },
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
      childCount: 5,
      className: 'EditorContent',
      onMouseMove: DomEventListenerFunctions.HandleMouseMove,
      onWheel: DomEventListenerFunctions.HandleWheel,
      type: VirtualDomElements.Div,
    },
    {
      childCount: 1,
      className: 'EditorInput',
      type: VirtualDomElements.Div,
    },
    {
      ariaAutoComplete: 'list',
      ariaMultiLine: 'true',
      ariaRoleDescription: 'editor',
      autocapitalize: 'off',
      autocomplete: 'off',
      autocorrect: 'off',
      childCount: 0,
      name: 'editor',
      onBeforeInput: DomEventListenerFunctions.HandleBeforeInput,
      onBlur: DomEventListenerFunctions.HandleBlur,
      onCompositionEnd: DomEventListenerFunctions.HandleCompositionEnd,
      onCompositionStart: DomEventListenerFunctions.HandleCompositionStart,
      onCompositionUpdate: DomEventListenerFunctions.HandleCompositionUpdate,
      onCut: DomEventListenerFunctions.HandleCut,
      onFocus: DomEventListenerFunctions.HandleFocus,
      onPaste: DomEventListenerFunctions.HandlePaste,
      role: 'textbox',
      spellcheck: false,
      type: VirtualDomElements.TextArea,
      wrap: 'off',
    },
    {
      childCount: 4,
      className: 'EditorLayers',
      type: VirtualDomElements.Div,
    },
    {
      childCount: 1,
      className: 'Selections',
      type: VirtualDomElements.Div,
    },
    {
      childCount: 0,
      className: 'EditorSelection',
      height: 4,
      left: 1,
      top: 2,
      type: VirtualDomElements.Div,
      width: 3,
    },
    {
      childCount: 1,
      className: 'EditorRows',
      onMouseDown: DomEventListenerFunctions.HandleMouseDown,
      onPointerDown: DomEventListenerFunctions.HandlePointerDown,
      type: VirtualDomElements.Div,
    },
    {
      childCount: 1,
      className: 'EditorRow',
      translate: '',
      type: VirtualDomElements.Div,
    },
    {
      childCount: 1,
      className: 'Token Comment',
      type: VirtualDomElements.Span,
    },
    text('#'),
    {
      childCount: 1,
      className: 'LayerCursor',
      type: VirtualDomElements.Div,
    },
    {
      childCount: 0,
      className: 'EditorCursor',
      translate: '144.962px 180px',
      type: VirtualDomElements.Div,
    },
    {
      childCount: 1,
      className: 'LayerDiagnostics',
      type: VirtualDomElements.Div,
    },
    {
      childCount: 0,
      className: 'Diagnostic DiagnosticError',
      height: 16,
      left: 4,
      top: 6,
      type: VirtualDomElements.Div,
      width: 12,
    },
    {
      childCount: 1,
      className: 'ScrollBarDiagnostics',
      type: VirtualDomElements.Div,
    },
    {
      childCount: 0,
      className: 'ScrollBarDiagnostic ScrollBarDiagnosticError',
      height: 3,
      top: 6,
      type: VirtualDomElements.Div,
    },
    {
      childCount: 1,
      className: 'ScrollBar ScrollBarVertical',
      onContextMenu: DomEventListenerFunctions.HandleContextMenu,
      onPointerDown: DomEventListenerFunctions.HandleScrollBarVerticalPointerDown,
      type: VirtualDomElements.Div,
    },
    {
      childCount: 0,
      className: 'ScrollBarThumb ScrollBarThumbVertical',
      type: VirtualDomElements.Div,
    },
    {
      childCount: 1,
      className: 'ScrollBar ScrollBarHorizontal',
      onPointerDown: DomEventListenerFunctions.HandleScrollBarHorizontalPointerDown,
      type: VirtualDomElements.Div,
    },
    {
      childCount: 0,
      className: 'ScrollBarThumb ScrollBarThumbHorizontal',
      style: 'width:24px;translate:0px 0px',
      type: VirtualDomElements.Div,
    },
  ])
})

test('getEditorVirtualDom adds a direct offset class to breadcrumb-aligned children', () => {
  const dom = GetEditorVirtualDom.getEditorVirtualDom({
    breadcrumbsEnabled: true,
    differences: [],
    gutterInfos: [1],
    minimapEnabled: true,
    textInfos: [],
    uid: 42,
  })

  expect(dom).toContainEqual(expect.objectContaining({ className: 'Gutter EditorBreadcrumbsOffset' }))
  expect(dom).toContainEqual(expect.objectContaining({ className: 'EditorContent EditorBreadcrumbsOffset' }))
  expect(dom).toContainEqual(expect.objectContaining({ className: 'EditorMinimap EditorBreadcrumbsOffset' }))
})

test('getEditorVirtualDom - folded line numbers', () => {
  const dom = GetEditorVirtualDom.getEditorVirtualDom({
    differences: [],
    maxLineY: 5,
    minLineY: 0,
    textInfos: [],
    uid: 1,
    visibleLineIndices: [0, 3, 4],
  })
  expect(dom).toContainEqual({
    childCount: 0,
    text: 4,
    type: VirtualDomElements.Text,
  })
  expect(dom).not.toContainEqual({
    childCount: 0,
    text: 2,
    type: VirtualDomElements.Text,
  })
})

test('getEditorVirtualDom - highlights the primary cursor line number', () => {
  const dom = GetEditorVirtualDom.getEditorVirtualDom({
    differences: [],
    gutterInfos: [1, 2, 3],
    primarySelectionIndex: 4,
    selections: new Uint32Array([0, 0, 0, 0, 1, 0, 1, 0]),
    textInfos: [],
    uid: 42,
  })

  expect(dom).toContainEqual({
    childCount: 1,
    className: 'LineNumber LineNumberActive',
    type: VirtualDomElements.Span,
  })
})

test('getEditorVirtualDom - does not highlight the primary cursor line number when disabled', () => {
  const dom = GetEditorVirtualDom.getEditorVirtualDom({
    differences: [],
    gutterInfos: [1, 2, 3],
    highlightActiveLineNumber: false,
    selections: new Uint32Array([1, 0, 1, 0]),
    textInfos: [],
    uid: 42,
  })

  expect(dom).not.toContainEqual(expect.objectContaining({ className: 'LineNumber LineNumberActive' }))
})

test('getEditorVirtualDom - breadcrumbs enabled', () => {
  const dom = GetEditorVirtualDom.getEditorVirtualDom({
    breadcrumbsEnabled: true,
    differences: [],
    documentSymbols: [],
    lineNumbers: false,
    lines: ['const value = 1'],
    selections: new Uint32Array([0, 0, 0, 0]),
    textInfos: [],
    uid: 42,
    uri: 'file:///workspace/src/file.ts',
    workspaceUri: 'file:///workspace',
  })

  expect(dom[0]).toStrictEqual(expect.objectContaining({ childCount: 2, className: 'Viewlet Editor' }))
  expect(dom[1]).toStrictEqual(expect.objectContaining({ ariaLabel: 'Breadcrumbs', className: 'EditorBreadcrumbs' }))
  expect(dom).toContainEqual(expect.objectContaining({ className: 'EditorBreadcrumb EditorBreadcrumbFile' }))
})

test('getEditorVirtualDom - line numbers disabled', () => {
  const dom = GetEditorVirtualDom.getEditorVirtualDom({
    differences: [],
    gutterInfos: [1],
    lineNumbers: false,
    textInfos: [],
    uid: 42,
  })

  expect(dom[0]).toStrictEqual({
    childCount: 1,
    className: 'Viewlet Editor',
    'data-uid': 42,
    onContextMenu: DomEventListenerFunctions.HandleContextMenu,
    onMouseOut: DomEventListenerFunctions.HandleMouseOut,
    onMouseOver: DomEventListenerFunctions.HandleMouseOver,
    role: 'code',
    type: VirtualDomElements.Div,
  })
  expect(dom.some((node) => node.className === 'Gutter')).toBe(false)
})

test('getEditorVirtualDom - gutter decorations remain visible when line numbers are disabled', () => {
  const dom = GetEditorVirtualDom.getEditorVirtualDom({
    differences: [],
    gutterDecorations: [{ rowIndex: 0, type: 'added' }],
    lineNumbers: false,
    maxLineY: 1,
    minLineY: 0,
    textInfos: [],
    uid: 42,
    visibleLineIndices: [0],
  })

  expect(dom[0]).toStrictEqual(expect.objectContaining({ childCount: 2 }))
  expect(dom).toContainEqual(expect.objectContaining({ className: 'Gutter' }))
  expect(dom).toContainEqual(expect.objectContaining({ className: 'EditorGutterDecoration EditorGutterDecorationAdded' }))
})

test('getEditorVirtualDom - minimap enabled', () => {
  const dom = GetEditorVirtualDom.getEditorVirtualDom({
    differences: [],
    lineNumbers: false,
    minimapEnabled: true,
    minimapLines: [
      [4, 'Token Keyword'],
      [3, 'Token String'],
    ],
    minLineY: 1,
    textInfos: [],
    uid: 42,
  })

  expect(dom[0]).toStrictEqual(expect.objectContaining({ childCount: 2 }))
  expect(dom).toContainEqual({
    ariaHidden: 'true',
    childCount: 0,
    className: 'EditorMinimap',
    'data-lineCount': 2,
    'data-visibleStart': 1,
    type: VirtualDomElements.Div,
  })
})

test('getEditorVirtualDom - load error', () => {
  const dom = GetEditorVirtualDom.getEditorVirtualDom({
    differences: [],
    loadError: 'Failed to read file',
    textInfos: [],
    uid: 42,
  })

  expect(dom).toStrictEqual([
    {
      childCount: 2,
      className: 'Viewlet TextEditorError',
      'data-uid': 42,
      role: 'code',
      type: VirtualDomElements.Div,
    },
    {
      childCount: 0,
      className: 'EditorTextIcon EditorTextIconError MaskIcon MaskIconError',
      type: VirtualDomElements.Div,
    },
    {
      childCount: 1,
      className: 'TextEditorErrorMessage',
      type: VirtualDomElements.Div,
    },
    text('Failed to read file'),
  ])
})

test('combining whitespace reduces row children without changing original tokens', () => {
  const textInfos = [['const', 'Token Keyword', ' ', 'Token Whitespace', 'x', 'Token Variable']]
  const options = { differences: [0], lineNumbers: false, textInfos, uid: 42 }
  const originalDom = GetEditorVirtualDom.getEditorVirtualDom(options)
  const combinedDom = GetEditorVirtualDom.getEditorVirtualDom({ ...options, combineWhitespaceTokens: true })
  expect(originalDom.find((node) => node.className === 'EditorRow')?.childCount).toBe(3)
  expect(combinedDom.find((node) => node.className === 'EditorRow')?.childCount).toBe(2)
  expect(combinedDom).toContainEqual(text('const '))
  expect(combinedDom.some((node) => node.className === 'Token Whitespace')).toBe(false)
  expect(GetEditorVirtualDom.getEditorVirtualDom(options)).toStrictEqual(originalDom)
})

test('derived render data overrides state diagnostics and scrollbars without changing the state', () => {
  const state = {
    diagnostics: [{ height: 3, type: 'error', width: 4, x: 1, y: 2 }],
    differences: [0],
    lineNumbers: false,
    scrollBarDiagnostics: [{ height: 3, top: 1, type: 'error' }],
    scrollBarWidth: 18,
    textInfos: [['selectiontarget', 'Token PlainText']],
    uid: 42,
    unnecessaryDiagnostics: [],
  }
  const derived = {
    diagnostics: [{ height: 6, type: 'warning', width: 8, x: 4, y: 5 }],
    scrollBarDiagnostics: [{ height: 5, top: 9, type: 'warning' }],
    scrollBarWidth: 30,
    unnecessaryDiagnostics: [],
  }
  const before = structuredClone(state)
  const expected = GetEditorVirtualDom.getEditorVirtualDom({ ...state, ...derived })
  const actual = GetEditorVirtualDom.getEditorVirtualDom(state, derived)
  expect(actual).toStrictEqual(expected)
  expect(state).toStrictEqual(before)
})

const getContent = (dom: readonly any[]): any => dom.find((node) => node.className === 'EditorContent')

test('getEditorVirtualDom listens for key up only while a definition link decoration is shown', () => {
  const options = { differences: [], lineNumbers: false, textInfos: [], uid: 42 }

  expect(getContent(GetEditorVirtualDom.getEditorVirtualDom({ ...options, decorations: [0, 3, 1, 0] }))).not.toHaveProperty('onKeyUp')
  expect(getContent(GetEditorVirtualDom.getEditorVirtualDom({ ...options, decorations: [0, 3, 1, 0, 4, 5, 2, 0] }))).toMatchObject({
    onKeyUp: DomEventListenerFunctions.HandleKeyUp,
  })
})
