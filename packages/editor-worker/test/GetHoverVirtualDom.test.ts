import { expect, test } from '@jest/globals'
import * as DomEventListenerFunctions from '../src/parts/DomEventListenerFunctions/DomEventListenerFunctions.ts'
import * as GetHoverVirtualDom from '../src/parts/GetHoverVirtualDom/GetHoverVirtualDom.ts'
import * as VirtualDomElements from '../src/parts/VirtualDomElements/VirtualDomElements.ts'

test('marks a single diagnostic as a diagnostic-only hover', () => {
  const dom = GetHoverVirtualDom.getHoverVirtualDom([], [], [{ message: 'Use const instead' }])

  expect(dom[0].className).toBe('Viewlet EditorHover EditorHoverDiagnosticOnly')
})

test('does not mark a hover with additional information as diagnostic-only', () => {
  const dom = GetHoverVirtualDom.getHoverVirtualDom([['const value = 1']], [], [{ message: 'Use const instead' }])

  expect(dom[0].className).toBe('Viewlet EditorHover')
})

test('adds editor pointer listeners and the editor uid to the hover root', () => {
  const dom = GetHoverVirtualDom.getHoverVirtualDom([], [], [], 42)

  expect(dom[0]).toStrictEqual(
    expect.objectContaining({
      'data-uid': 42,
      onMouseDown: DomEventListenerFunctions.HandleHoverMouseDown,
      onMouseOut: DomEventListenerFunctions.HandleMouseOut,
      onMouseOver: DomEventListenerFunctions.HandleMouseOver,
      tabIndex: 0,
    }),
  )
})

test('keeps nested Markdown, multiline signatures, diagnostics and the sash as siblings', () => {
  const markdown = [
    { childCount: 2, className: 'Markdown', type: 4 },
    { childCount: 1, type: 4 },
    { childCount: 0, text: 'API guide', type: 12 },
    { childCount: 1, type: 4 },
    { childCount: 0, text: 'const answer = 42\n', type: 12 },
  ]
  const dom = GetHoverVirtualDom.getHoverVirtualDom(
    [
      ['first line', 'TokenText'],
      ['second line', 'TokenText'],
    ],
    markdown,
    [{ message: 'diagnostic' }],
  )
  const children = []
  let pending = 0
  for (const node of dom.slice(1)) {
    if (pending === 0) {
      children.push(node)
    } else {
      pending--
    }
    pending += node.childCount
  }
  expect(pending).toBe(0)
  expect(dom[0].childCount).toBe(4)
  expect(children.map((node) => node.className)).toStrictEqual([
    'HoverDisplayString HoverEditorRow',
    'HoverDisplayString',
    'HoverDocumentation',
    'Sash SashVertical SashResize',
  ])
  expect(children[2].childCount).toBe(1)
  expect(dom).toStrictEqual(expect.arrayContaining(markdown))
})

test('lays diagnostics out as editor-row lines with a line break between them', () => {
  const dom = GetHoverVirtualDom.getHoverVirtualDom(
    [],
    [],
    [{ code: 'rule-a', message: 'First message', source: 'diagnostic-test' }, { message: 'Second message' }],
  )

  expect(dom[1]).toStrictEqual({
    childCount: 5,
    className: 'HoverDisplayString HoverEditorRow',
    type: VirtualDomElements.Div,
  })
  expect(dom.slice(2, 6)).toStrictEqual([
    expect.objectContaining({ className: 'HoverProblemMessage' }),
    { childCount: 0, text: 'First message', type: VirtualDomElements.Text },
    expect.objectContaining({ className: 'HoverProblemDetail' }),
    { childCount: 0, text: 'diagnostic-test (rule-a)', type: VirtualDomElements.Text },
  ])
  expect(dom[6]).toStrictEqual({ childCount: 0, type: VirtualDomElements.Br })
  expect(dom.slice(7, 11)).toStrictEqual([
    expect.objectContaining({ className: 'HoverProblemMessage' }),
    { childCount: 0, text: 'Second message', type: VirtualDomElements.Text },
    expect.objectContaining({ className: 'HoverProblemDetail' }),
    { childCount: 0, text: '', type: VirtualDomElements.Text },
  ])
})

const documentation = (value: string) => [{ childCount: 0, text: value, type: 12 }]

test('shows the hovers of several extensions below each other', () => {
  const dom = GetHoverVirtualDom.getHoverVirtualDom([['a', 'Token']], documentation('first'), [], 1, [
    { documentationVirtualDom: documentation('second'), lineInfos: [] },
    { documentationVirtualDom: documentation('third'), lineInfos: [['c', 'Token']] },
  ])

  expect(dom[0].childCount).toBe(6)
  expect(dom.filter((node) => node.type === VirtualDomElements.Div).map((node) => node.className)).toStrictEqual([
    'Viewlet EditorHover',
    'HoverDisplayString',
    'HoverEditorRow',
    'HoverDocumentation',
    'HoverDocumentation HoverDocumentationSeparated',
    'HoverDisplayString',
    'HoverEditorRow',
    'HoverDocumentation',
    'Sash SashVertical SashResize',
  ])
  expect(dom.flatMap((node) => ('text' in node ? [node.text] : []))).toStrictEqual(['a', 'first', 'second', 'c', 'third'])
})
