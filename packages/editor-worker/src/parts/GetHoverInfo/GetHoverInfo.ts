import type { VirtualDomNode } from '../VirtualDomNode/VirtualDomNode.ts'
import * as Assert from '../Assert/Assert.ts'
import { diagnosticContainsPosition } from '../DiagnosticContainsPosition/DiagnosticContainsPosition.ts'
import * as GetWordAt from '../EditorCommand/EditorCommandGetWordAt.ts'
import * as EditorPosition from '../EditorCommand/EditorCommandPosition.ts'
import * as Editors from '../EditorStates/EditorStates.ts'
import * as GetDiagnosticHoverText from '../GetDiagnosticHoverText/GetDiagnosticHoverText.ts'
import * as GetRenderedMarkdownText from '../GetRenderedMarkdownText/GetRenderedMarkdownText.ts'
import * as HighlightMarkdownCodeBlocks from '../HighlightMarkdownCodeBlocks/HighlightMarkdownCodeBlocks.ts'
import * as Hover from '../Hover/Hover.ts'
import * as Markdown from '../Markdown/Markdown.ts'
import * as MeasureLongestLineWidth from '../MeasureLongestLineWidth/MeasureLongestLineWidth.ts'
import * as MeasureTextHeight from '../MeasureTextHeight/MeasureTextHeight.ts'
import * as TextDocument from '../TextDocument/TextDocument.ts'
import * as TokenizeCodeBlock from '../TokenizeCodeBlock/TokenizeCodeBlock.ts'
import * as VirtualDomElements from '../VirtualDomElements/VirtualDomElements.ts'
import { text } from '../VirtualDomHelpers/VirtualDomHelpers.ts'

const getMatchingDiagnostics = (diagnostics: any, rowIndex: number, columnIndex: number) => {
  const matching: any[] = []
  for (const diagnostic of diagnostics) {
    if (diagnosticContainsPosition(diagnostic, rowIndex, columnIndex)) {
      matching.push(diagnostic)
    }
  }
  return matching
}

const fallbackDisplayStringLanguageId = 'typescript' // TODO remove this

const hoverDocumentationFontSize = 15
const hoverDocumentationFontFamily = 'Fira Code'
const hoverDocumentationLineHeight = '1.33333'
const maximumHoverWidth = 600
const minimumHoverWidth = 80
const maximumHeight = 300
// 8px padding on each side of the hover content plus a 1px border on each side.
const hoverHorizontalChrome = 18
// 8px padding on each side of a markdown code block.
const codeBlockHorizontalChrome = 16
// Heights are measured in a textarea, which can wrap text a few pixels earlier than the canvas width used here.
// The margin keeps short text on one line, so the width errs slightly wide.
const measurementMarginRatio = 0.1
const measurementSlack = 2
const defaultTabSize = 4

interface TextStyle {
  readonly charWidth: number
  readonly fontFamily: string
  readonly fontSize: number
  readonly fontWeight: number
  readonly isMonoSpaceFont: boolean
  readonly letterSpacing: number
}

const measureLongestLine = (text: string, style: TextStyle, tabSize: number): Promise<number> => {
  const lines = text.split(/\r?\n/).map((line) => line.split('\t').join(' '.repeat(tabSize)))
  return MeasureLongestLineWidth.measureLongestLineWidth(
    lines,
    style.fontWeight,
    style.fontSize,
    style.fontFamily,
    style.letterSpacing,
    style.isMonoSpaceFont,
    style.charWidth,
  )
}
const plainTextLineBreak: VirtualDomNode = {
  childCount: 0,
  type: VirtualDomElements.Br,
}

const getPlainTextVirtualDom = (documentation: string) => {
  const lines = documentation.split(/\r?\n/)
  return lines.flatMap((line, index) => {
    const nodes: VirtualDomNode[] = index === 0 ? [] : [plainTextLineBreak]
    if (line) {
      nodes.push(text(line))
    }
    return nodes
  })
}

const getMarkdownDocumentationVirtualDom = async (documentation: string) => {
  const virtualDom = await Markdown.getVirtualDomFromMarkdown(documentation)
  return HighlightMarkdownCodeBlocks.highlightMarkdownCodeBlocks(virtualDom)
}

export const getEditorHoverInfo = async (editorUid: number, position: any) => {
  Assert.number(editorUid)
  const instance = Editors.get(editorUid)
  const editor = instance.newState
  const { selections } = editor
  const { columnIndex, rowIndex } = position || { columnIndex: selections[1], rowIndex: selections[0] }
  const offset = TextDocument.offsetAt(editor, rowIndex, columnIndex)
  const diagnostics = editor.diagnostics || []
  const matchingDiagnostics = getMatchingDiagnostics(diagnostics, rowIndex, columnIndex)
  let hover
  try {
    hover = await Hover.getHover(editor, offset)
  } catch {}
  if (!hover && matchingDiagnostics.length === 0) {
    return undefined
  }
  const { displayString = '', displayStringLanguageId = '', documentation = '', documentationFormat } = hover || {}
  if (!displayString.trim() && !documentation.trim() && matchingDiagnostics.length === 0) {
    return undefined
  }
  const tokenizerPath = ''
  const lineInfos = displayString
    ? await TokenizeCodeBlock.tokenizeCodeBlock(displayString, displayStringLanguageId || fallbackDisplayStringLanguageId, tokenizerPath)
    : []
  const documentationVirtualDom = documentation
    ? documentationFormat === 'plaintext'
      ? getPlainTextVirtualDom(documentation)
      : await getMarkdownDocumentationVirtualDom(documentation)
    : []
  const wordPart = GetWordAt.getWordBefore(editor, rowIndex, columnIndex)
  const wordStart = columnIndex - wordPart.length
  // Measure what the hover displays, not the markdown source: link URLs and code fences are not rendered as text.
  const documentationText =
    documentationFormat === 'plaintext' ? documentation : GetRenderedMarkdownText.getRenderedMarkdownText(documentationVirtualDom)
  // Each diagnostic starts on its own line in the hover, so measure the same text in the same layout.
  const diagnosticText = matchingDiagnostics.map(GetDiagnosticHoverText.getDiagnosticHoverText).join('\n')
  const tabSize = editor.tabSize || defaultTabSize
  const editorTextStyle: TextStyle = {
    charWidth: editor.charWidth,
    fontFamily: editor.fontFamily,
    fontSize: editor.fontSize,
    fontWeight: editor.fontWeight,
    isMonoSpaceFont: editor.isMonospaceFont,
    letterSpacing: editor.letterSpacing,
  }
  const documentationTextStyle: TextStyle = {
    charWidth: 0,
    fontFamily: hoverDocumentationFontFamily,
    fontSize: hoverDocumentationFontSize,
    fontWeight: 400,
    isMonoSpaceFont: false,
    letterSpacing: 0,
  }
  // The width follows the longest line of each part, so short hovers are not padded to the maximum.
  // Lines wider than the maximum wrap, and their height is measured at the maximum width below.
  const hasCodeBlock = documentationVirtualDom.some((node) => node.type === VirtualDomElements.Pre)
  const longestLineWidths = await Promise.all([
    displayString ? measureLongestLine(displayString, editorTextStyle, tabSize) : 0,
    diagnosticText ? measureLongestLine(diagnosticText, editorTextStyle, tabSize) : 0,
    documentationText ? measureLongestLine(documentationText, documentationTextStyle, tabSize) : 0,
  ])
  const [displayStringLineWidth, diagnosticLineWidth, documentationLineWidth] = longestLineWidths
  const contentWidth = Math.max(displayStringLineWidth, diagnosticLineWidth, documentationLineWidth + (hasCodeBlock ? codeBlockHorizontalChrome : 0))
  const width = Math.min(
    maximumHoverWidth,
    Math.max(minimumHoverWidth, Math.ceil(contentWidth * (1 + measurementMarginRatio)) + hoverHorizontalChrome + measurementSlack),
  )
  const innerWidth = width - hoverHorizontalChrome
  const documentationInnerWidth = hasCodeBlock ? innerWidth - codeBlockHorizontalChrome : innerWidth
  const documentationHeight = documentation
    ? await MeasureTextHeight.measureTextBlockHeight(
        documentationText,
        hoverDocumentationFontFamily,
        hoverDocumentationFontSize,
        hoverDocumentationLineHeight,
        documentationInnerWidth,
      )
    : 0
  const measuredDisplayStringHeight = displayString
    ? await MeasureTextHeight.measureTextBlockHeight(displayString, editor.fontFamily, editor.fontSize, `${editor.rowHeight}px`, innerWidth)
    : 0
  const displayStringHeight = displayString
    ? measuredDisplayStringHeight + (measuredDisplayStringHeight > editor.rowHeight ? editor.rowHeight : 0) + 12
    : 0
  const diagnosticsHeight = diagnosticText
    ? (await MeasureTextHeight.measureTextBlockHeight(diagnosticText, editor.fontFamily, editor.fontSize, `${editor.rowHeight}px`, innerWidth)) +
      GetDiagnosticHoverText.diagnosticHoverChromeHeight
    : 0
  const height = Math.min(
    diagnosticsHeight + displayStringHeight + (documentation ? documentationHeight + 11 : 0) || 20,
    maximumHeight,
    editor.height,
  )
  const x = Math.max(editor.x, Math.min(EditorPosition.x(editor, rowIndex, wordStart), editor.x + editor.width - width))
  const rowBottom = EditorPosition.y(editor, rowIndex, wordStart)
  const y = rowBottom + height <= editor.y + editor.height ? rowBottom : Math.max(editor.y, rowBottom - editor.rowHeight - height)
  return {
    documentation,
    documentationVirtualDom,
    height,
    lineInfos,
    matchingDiagnostics,
    width,
    x,
    y,
  }
}
