import { afterEach, expect, jest, test } from '@jest/globals'
import * as Editors from '../src/parts/EditorStates/EditorStates.ts'
import * as TokenizerState from '../src/parts/TokenizerState/TokenizerState.ts'
import * as VirtualDomElements from '../src/parts/VirtualDomElements/VirtualDomElements.ts'

const getHover = jest.fn<(...args: any[]) => Promise<any>>()
const measureTextBlockHeight = jest.fn<(...args: any[]) => Promise<number>>(async () => 20)
const tokenizeCodeBlock = jest.fn<(...args: any[]) => Promise<any[]>>(async () => [])
const measureTextWidth = jest.fn<(text: string) => Promise<number>>(async (text) => text.length * 8)

jest.unstable_mockModule('../src/parts/Hover/Hover.ts', () => ({
  getHover,
}))

jest.unstable_mockModule('../src/parts/MeasureTextHeight/MeasureTextHeight.ts', () => ({
  measureTextBlockHeight,
}))

jest.unstable_mockModule('../src/parts/TokenizeCodeBlock/TokenizeCodeBlock.ts', () => ({
  tokenizeCodeBlock,
}))

jest.unstable_mockModule('../src/parts/MeasureTextWidth/MeasureTextWidth.ts', () => ({
  measureTextWidth,
  measureTextWidths: jest.fn(async (texts: string[]) => texts.map((text) => text.length * 8)),
}))

const getVirtualDomFromMarkdown = jest.fn<(...args: any[]) => Promise<any[]>>(async () => [])
jest.unstable_mockModule('../src/parts/Markdown/Markdown.ts', () => ({ getVirtualDomFromMarkdown }))

const GetHoverInfo = await import('../src/parts/GetHoverInfo/GetHoverInfo.ts')

const diagnostic = {
  code: 'no-unused-vars',
  columnIndex: 6,
  endColumnIndex: 17,
  endRowIndex: 0,
  message: "'unusedValue' is assigned a value but never used.",
  rowIndex: 0,
  source: 'eslint',
  type: 'error',
  uri: 'file:///test.js',
}

const editor = {
  columnWidth: 10,
  diagnostics: [diagnostic],
  fontFamily: 'Fira Code',
  fontSize: 15,
  height: 400,
  lines: ['const unusedValue = 1'],
  rowHeight: 20,
  selections: [0, 0],
  uid: 1,
  width: 800,
  x: 0,
  y: 0,
}

afterEach(() => {
  Editors.dispose(editor.uid)
  getHover.mockReset()
  getVirtualDomFromMarkdown.mockClear()
  measureTextBlockHeight.mockClear()
  tokenizeCodeBlock.mockClear()
})

test('returns diagnostic hover info when no language hover provider exists', async () => {
  getHover.mockRejectedValue(new Error('No hover provider found'))
  Editors.set(editor.uid, editor as any, editor as any)

  const result = await GetHoverInfo.getEditorHoverInfo(editor.uid, {
    columnIndex: 8,
    rowIndex: 0,
  })

  expect(result).toStrictEqual({
    additionalSections: [],
    documentation: '',
    documentationVirtualDom: [],
    height: 28,
    lineInfos: [],
    matchingDiagnostics: [diagnostic],
    width: 600,
    x: 60,
    y: 20,
  })
  expect(tokenizeCodeBlock).not.toHaveBeenCalled()
})

test('sizes a wrapped diagnostic hover to its measured content height', async () => {
  getHover.mockRejectedValue(new Error('No hover provider found'))
  measureTextBlockHeight.mockResolvedValueOnce(60)
  Editors.set(editor.uid, editor as any, editor as any)

  const result = await GetHoverInfo.getEditorHoverInfo(editor.uid, {
    columnIndex: 8,
    rowIndex: 0,
  })

  expect(result).toStrictEqual(expect.objectContaining({ height: 68 }))
  expect(measureTextBlockHeight).toHaveBeenCalledWith(
    "'unusedValue' is assigned a value but never used. eslint (no-unused-vars)",
    'Fira Code',
    15,
    '20px',
    582,
  )
})

test('clamps a long diagnostic hover to the maximum height', async () => {
  getHover.mockRejectedValue(new Error('No hover provider found'))
  measureTextBlockHeight.mockResolvedValueOnce(400)
  Editors.set(editor.uid, editor as any, editor as any)

  const result = await GetHoverInfo.getEditorHoverInfo(editor.uid, {
    columnIndex: 8,
    rowIndex: 0,
  })

  expect(result).toStrictEqual(expect.objectContaining({ height: 300 }))
})

test('allows for a line of wrapping variance in language hover height', async () => {
  const displayString =
    '(alias) new OrbitControls<THREE.PerspectiveCamera>(object: THREE.PerspectiveCamera, domElement?: HTMLElement | SVGElement | null): OrbitControls<THREE.PerspectiveCamera>'
  getHover.mockResolvedValue({ displayString, displayStringLanguageId: 'typescript' })
  tokenizeCodeBlock.mockResolvedValueOnce([[displayString]])
  measureTextBlockHeight.mockResolvedValueOnce(80)
  const editorWithoutDiagnostics = { ...editor, diagnostics: [] }
  Editors.set(editor.uid, editorWithoutDiagnostics as any, editorWithoutDiagnostics as any)

  const result = await GetHoverInfo.getEditorHoverInfo(editor.uid, {
    columnIndex: 8,
    rowIndex: 0,
  })

  expect(result).toStrictEqual(expect.objectContaining({ height: 112 }))
  expect(measureTextBlockHeight).toHaveBeenCalledWith(displayString, 'Fira Code', 15, '20px', 582)
})

test('sizes a combined diagnostic and language hover to its content', async () => {
  getHover.mockResolvedValue({
    displayString: 'const unusedValue: 1',
    displayStringLanguageId: 'typescript',
    documentation: '',
  })
  const lineInfos = [['const unusedValue: 1']]
  tokenizeCodeBlock.mockResolvedValueOnce(lineInfos)
  Editors.set(editor.uid, editor as any, editor as any)

  const result = await GetHoverInfo.getEditorHoverInfo(editor.uid, {
    columnIndex: 8,
    rowIndex: 0,
  })

  expect(result).toStrictEqual(expect.objectContaining({ height: 60, lineInfos, y: 20 }))
})

test('measures only the rendered text when a diagnostic has no source or code', async () => {
  getHover.mockRejectedValue(new Error('No hover provider found'))
  const messageOnlyDiagnostic = { ...diagnostic, code: undefined, source: undefined }
  const messageOnlyEditor = { ...editor, diagnostics: [messageOnlyDiagnostic] }
  Editors.set(editor.uid, messageOnlyEditor as any, messageOnlyEditor as any)

  const result = await GetHoverInfo.getEditorHoverInfo(editor.uid, { columnIndex: 8, rowIndex: 0 })

  expect(result).toStrictEqual(expect.objectContaining({ height: 28, width: 452 }))
  expect(measureTextBlockHeight).toHaveBeenCalledWith(diagnostic.message, 'Fira Code', 15, '20px', 434)
})

test('measures the source without the code when only the source is known', async () => {
  getHover.mockRejectedValue(new Error('No hover provider found'))
  const sourceOnlyEditor = { ...editor, diagnostics: [{ ...diagnostic, code: undefined }] }
  Editors.set(editor.uid, sourceOnlyEditor as any, sourceOnlyEditor as any)

  await GetHoverInfo.getEditorHoverInfo(editor.uid, { columnIndex: 8, rowIndex: 0 })

  expect(measureTextBlockHeight).toHaveBeenCalledWith(`${diagnostic.message} eslint`, 'Fira Code', 15, '20px', 495)
})

test('measures the code without the source when only the code is known', async () => {
  getHover.mockRejectedValue(new Error('No hover provider found'))
  const codeOnlyEditor = { ...editor, diagnostics: [{ ...diagnostic, source: undefined }] }
  Editors.set(editor.uid, codeOnlyEditor as any, codeOnlyEditor as any)

  await GetHoverInfo.getEditorHoverInfo(editor.uid, { columnIndex: 8, rowIndex: 0 })

  expect(measureTextBlockHeight).toHaveBeenCalledWith(`${diagnostic.message} (no-unused-vars)`, 'Fira Code', 15, '20px', 582)
})

test('measures each matching diagnostic on its own line', async () => {
  getHover.mockRejectedValue(new Error('No hover provider found'))
  const secondDiagnostic = { ...diagnostic, code: 'second-rule', message: 'Second message', source: 'other' }
  const twoDiagnosticsEditor = { ...editor, diagnostics: [diagnostic, secondDiagnostic] }
  Editors.set(editor.uid, twoDiagnosticsEditor as any, twoDiagnosticsEditor as any)

  await GetHoverInfo.getEditorHoverInfo(editor.uid, { columnIndex: 8, rowIndex: 0 })

  expect(measureTextBlockHeight).toHaveBeenCalledWith(
    "'unusedValue' is assigned a value but never used. eslint (no-unused-vars)\nSecond message other (second-rule)",
    'Fira Code',
    15,
    '20px',
    582,
  )
})

test('returns no hover info outside the diagnostic range when no language hover exists', async () => {
  getHover.mockResolvedValue(undefined)
  Editors.set(editor.uid, editor as any, editor as any)

  const result = await GetHoverInfo.getEditorHoverInfo(editor.uid, {
    columnIndex: 2,
    rowIndex: 0,
  })

  expect(result).toBeUndefined()
})

test('returns no hover info when the language hover has no content', async () => {
  getHover.mockResolvedValue({})
  const editorWithoutDiagnostics = { ...editor, diagnostics: [] }
  Editors.set(editor.uid, editorWithoutDiagnostics as any, editorWithoutDiagnostics as any)

  const result = await GetHoverInfo.getEditorHoverInfo(editor.uid, {
    columnIndex: 8,
    rowIndex: 0,
  })

  expect(result).toBeUndefined()
})

test('returns matching diagnostics when the language hover has no content', async () => {
  getHover.mockResolvedValue({ displayString: '', documentation: '' })
  Editors.set(editor.uid, editor as any, editor as any)

  const result = await GetHoverInfo.getEditorHoverInfo(editor.uid, {
    columnIndex: 8,
    rowIndex: 0,
  })

  expect(result).toStrictEqual(expect.objectContaining({ matchingDiagnostics: [diagnostic] }))
})

test('returns diagnostic hover info for an empty diagnostic range', async () => {
  getHover.mockResolvedValue(undefined)
  const emptyDiagnostic = {
    ...diagnostic,
    columnIndex: 20,
    endColumnIndex: 20,
  }
  const emptyDiagnosticEditor = {
    ...editor,
    diagnostics: [emptyDiagnostic],
  }
  Editors.set(editor.uid, emptyDiagnosticEditor as any, emptyDiagnosticEditor as any)

  await expect(GetHoverInfo.getEditorHoverInfo(editor.uid, { columnIndex: 20, rowIndex: 0 })).resolves.toStrictEqual(
    expect.objectContaining({ matchingDiagnostics: [emptyDiagnostic] }),
  )
  await expect(GetHoverInfo.getEditorHoverInfo(editor.uid, { columnIndex: 19, rowIndex: 0 })).resolves.toBeUndefined()
})

test('matches a diagnostic on each covered row but excludes its end position', async () => {
  getHover.mockResolvedValue(undefined)
  const multilineDiagnostic = {
    ...diagnostic,
    columnIndex: 3,
    endColumnIndex: 4,
    endRowIndex: 1,
  }
  const multilineEditor = {
    ...editor,
    diagnostics: [multilineDiagnostic],
    lines: ['first line', 'second line'],
  }
  Editors.set(editor.uid, multilineEditor as any, multilineEditor as any)

  await expect(GetHoverInfo.getEditorHoverInfo(editor.uid, { columnIndex: 8, rowIndex: 0 })).resolves.toStrictEqual(
    expect.objectContaining({ matchingDiagnostics: [multilineDiagnostic] }),
  )
  await expect(GetHoverInfo.getEditorHoverInfo(editor.uid, { columnIndex: 3, rowIndex: 1 })).resolves.toStrictEqual(
    expect.objectContaining({ matchingDiagnostics: [multilineDiagnostic] }),
  )
  await expect(GetHoverInfo.getEditorHoverInfo(editor.uid, { columnIndex: 4, rowIndex: 1 })).resolves.toBeUndefined()
})

test('places the hover above a diagnostic when it does not fit below', async () => {
  getHover.mockResolvedValue(undefined)
  const bottomDiagnostic = {
    ...diagnostic,
    columnIndex: 0,
    endColumnIndex: 4,
    endRowIndex: 19,
    rowIndex: 19,
  }
  const bottomEditor = {
    ...editor,
    diagnostics: [bottomDiagnostic],
    lines: 'test\n'.repeat(20).trimEnd().split('\n'),
  }
  Editors.set(editor.uid, bottomEditor as any, bottomEditor as any)

  const result = await GetHoverInfo.getEditorHoverInfo(editor.uid, {
    columnIndex: 2,
    rowIndex: 19,
  })

  expect(result).toStrictEqual(expect.objectContaining({ height: 28, y: 352 }))
})

test('clamps the hover width and horizontal position to the editor', async () => {
  getHover.mockResolvedValue(undefined)
  const rightDiagnostic = {
    ...diagnostic,
    columnIndex: 70,
    endColumnIndex: 75,
  }
  const rightEditor = {
    ...editor,
    diagnostics: [rightDiagnostic],
    lines: [' '.repeat(80)],
  }
  Editors.set(editor.uid, rightEditor as any, rightEditor as any)

  const result = await GetHoverInfo.getEditorHoverInfo(editor.uid, {
    columnIndex: 72,
    rowIndex: 0,
  })

  expect(result).toStrictEqual(expect.objectContaining({ x: 200 }))
})

test('converts documentation while preserving signatures and matching diagnostics', async () => {
  const documentation = 'Read [API](https://example.com).\n\n```ts\nconst answer = 42\n```'
  const documentationVirtualDom = [{ childCount: 0, className: 'Markdown', type: 4 }]
  getVirtualDomFromMarkdown.mockResolvedValueOnce(documentationVirtualDom)
  getHover.mockResolvedValue({ displayString: 'signature', documentation })
  tokenizeCodeBlock.mockResolvedValueOnce([['signature']])
  Editors.set(editor.uid, editor as any, editor as any)
  const result = await GetHoverInfo.getEditorHoverInfo(editor.uid, { columnIndex: 8, rowIndex: 0 })
  expect(getVirtualDomFromMarkdown).toHaveBeenCalledWith(documentation)
  expect(result).toStrictEqual(
    expect.objectContaining({ documentation, documentationVirtualDom, lineInfos: [['signature']], matchingDiagnostics: [diagnostic] }),
  )
})

test('renders plaintext documentation literally without Markdown conversion', async () => {
  const documentation = 'Use **literal** text: http://localhost:3001\n<example>'
  getHover.mockResolvedValue({ documentation, documentationFormat: 'plaintext' })
  Editors.set(editor.uid, editor as any, editor as any)

  const result = await GetHoverInfo.getEditorHoverInfo(editor.uid, { columnIndex: 8, rowIndex: 0 })

  expect(getVirtualDomFromMarkdown).not.toHaveBeenCalled()
  expect(result).toStrictEqual(
    expect.objectContaining({
      documentation,
      documentationVirtualDom: [
        { childCount: 0, text: 'Use **literal** text: http://localhost:3001', type: 12 },
        { childCount: 0, type: 55 },
        { childCount: 0, text: '<example>', type: 12 },
      ],
    }),
  )
})

test('measures rendered markdown without link URLs or code fence markers', async () => {
  const documentation =
    'Read [MDN Reference](https://developer.mozilla.org/en-US/docs/Web/CSS/some/very/long/path/that/would/wrap).\n\n```css\ncolor: red;\n```'
  const documentationVirtualDom = [
    { childCount: 2, type: 4 },
    { childCount: 2, type: 50 },
    { childCount: 0, text: 'Read ', type: 12 },
    { childCount: 1, type: 53 },
    { childCount: 0, text: 'MDN Reference', type: 12 },
    { childCount: 1, type: 51 },
    { childCount: 0, text: 'color: red;', type: 12 },
  ]
  getVirtualDomFromMarkdown.mockResolvedValueOnce(documentationVirtualDom)
  getHover.mockResolvedValue({ documentation })
  const editorWithoutDiagnostics = { ...editor, diagnostics: [] }
  Editors.set(editor.uid, editorWithoutDiagnostics as any, editorWithoutDiagnostics as any)

  await GetHoverInfo.getEditorHoverInfo(editor.uid, { columnIndex: 8, rowIndex: 0 })

  // The code block adds its 16px horizontal padding, so the text is measured 16px narrower than the hover content.
  expect(measureTextBlockHeight).toHaveBeenCalledWith('Read MDN Reference\ncolor: red;', 'Fira Code', 15, '1.33333', 162)
})

test('highlights fenced code blocks in the documentation with the token classes of their language', async () => {
  getHover.mockResolvedValue({ displayString: 'signature', documentation: 'Example', documentationFormat: 'markdown' })
  getVirtualDomFromMarkdown.mockResolvedValueOnce([
    { childCount: 1, type: VirtualDomElements.Pre },
    { childCount: 1, className: 'language-ts', type: VirtualDomElements.Code },
    { childCount: 0, text: 'const a = 1', type: VirtualDomElements.Text },
  ])
  TokenizerState.set('typescript', {})
  tokenizeCodeBlock.mockResolvedValueOnce([[]]).mockResolvedValueOnce([['const', 'Token Keyword', ' a = 1', 'Token Text']])
  const editorWithoutDiagnostics = { ...editor, diagnostics: [] }
  Editors.set(editor.uid, editorWithoutDiagnostics as any, editorWithoutDiagnostics as any)

  const result = await GetHoverInfo.getEditorHoverInfo(editor.uid, {
    columnIndex: 8,
    rowIndex: 0,
  })

  expect(result?.documentationVirtualDom).toStrictEqual([
    { childCount: 1, type: VirtualDomElements.Pre },
    { childCount: 2, className: 'language-ts', type: VirtualDomElements.Code },
    { childCount: 1, className: 'Token Keyword', type: VirtualDomElements.Span },
    { childCount: 0, text: 'const', type: VirtualDomElements.Text },
    { childCount: 1, className: 'Token Text', type: VirtualDomElements.Span },
    { childCount: 0, text: ' a = 1', type: VirtualDomElements.Text },
  ])
})

test('sizes a short hover to its content', async () => {
  getHover.mockResolvedValue({ displayString: 'const value: number', displayStringLanguageId: 'typescript' })
  tokenizeCodeBlock.mockResolvedValueOnce([['const value: number']])
  const editorWithoutDiagnostics = { ...editor, diagnostics: [] }
  Editors.set(editor.uid, editorWithoutDiagnostics as any, editorWithoutDiagnostics as any)

  const result = await GetHoverInfo.getEditorHoverInfo(editor.uid, { columnIndex: 8, rowIndex: 0 })

  // 19 characters at 8px each, plus a 10% measurement margin, 18px of hover padding and border and 2px of slack
  expect(result).toStrictEqual(expect.objectContaining({ width: 188 }))
  expect(measureTextBlockHeight).toHaveBeenCalledWith('const value: number', 'Fira Code', 15, '20px', 170)
})

test('uses the widest of the display string and the documentation for the hover width', async () => {
  getHover.mockResolvedValue({
    displayString: 'ab',
    displayStringLanguageId: 'typescript',
    documentation: 'Read the documentation here',
    documentationFormat: 'plaintext',
  })
  const editorWithoutDiagnostics = { ...editor, diagnostics: [] }
  Editors.set(editor.uid, editorWithoutDiagnostics as any, editorWithoutDiagnostics as any)

  const result = await GetHoverInfo.getEditorHoverInfo(editor.uid, { columnIndex: 8, rowIndex: 0 })

  expect(result).toStrictEqual(expect.objectContaining({ width: 258 }))
  expect(measureTextBlockHeight).toHaveBeenCalledWith('Read the documentation here', 'Fira Code', 15, '1.33333', 240)
})

test('keeps content wider than the maximum width at the maximum width and wraps it there', async () => {
  const displayString = 'x'.repeat(100)
  getHover.mockResolvedValue({ displayString, displayStringLanguageId: 'typescript' })
  tokenizeCodeBlock.mockResolvedValueOnce([[displayString]])
  const editorWithoutDiagnostics = { ...editor, diagnostics: [] }
  Editors.set(editor.uid, editorWithoutDiagnostics as any, editorWithoutDiagnostics as any)

  const result = await GetHoverInfo.getEditorHoverInfo(editor.uid, { columnIndex: 8, rowIndex: 0 })

  expect(result).toStrictEqual(expect.objectContaining({ width: 600 }))
  expect(measureTextBlockHeight).toHaveBeenCalledWith(displayString, 'Fira Code', 15, '20px', 582)
})

const plainText = (value: string) => ({ documentation: value, documentationFormat: 'plaintext' })

test('returns the hovers of several extensions in order and sizes the hover to all of them', async () => {
  getHover.mockResolvedValue({
    ...plainText('first'),
    additionalHovers: [
      { displayString: 'second', displayStringLanguageId: 'typescript', ...plainText('second documentation') },
      { displayString: '', documentation: ' ' },
      plainText('third'),
    ],
  })
  tokenizeCodeBlock.mockResolvedValueOnce([['second', 'Token']])
  const editorWithoutDiagnostics = { ...editor, diagnostics: [] }
  Editors.set(editor.uid, editorWithoutDiagnostics as any, editorWithoutDiagnostics as any)

  const result = await GetHoverInfo.getEditorHoverInfo(editor.uid, { columnIndex: 8, rowIndex: 0 })

  expect(result).toStrictEqual(
    expect.objectContaining({
      additionalSections: [
        { documentationVirtualDom: [{ childCount: 0, text: 'second documentation', type: 12 }], lineInfos: [['second', 'Token']] },
        { documentationVirtualDom: [{ childCount: 0, text: 'third', type: 12 }], lineInfos: [] },
      ],
      documentation: 'first',
      documentationVirtualDom: [{ childCount: 0, text: 'first', type: 12 }],
      // first: 20 + 11, second: 20 + 12 + 20 + 11, third: 20 + 11 and the border above it
      height: 126,
      lineInfos: [],
      // 'second documentation' is the longest line: 20 characters at 8px, plus the margin, chrome and slack
      width: 196,
    }),
  )
})

test('ignores hover properties with a wrong type', async () => {
  getHover.mockResolvedValue({ additionalHovers: 'invalid', displayString: 5, documentation: 'docs', documentationFormat: 'plaintext' })
  Editors.set(editor.uid, editor as any, editor as any)

  const result = await GetHoverInfo.getEditorHoverInfo(editor.uid, { columnIndex: 8, rowIndex: 0 })

  expect(result).toStrictEqual(expect.objectContaining({ additionalSections: [], documentation: 'docs', lineInfos: [] }))
})
