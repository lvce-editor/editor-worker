import type { Hover as HoverResult } from '../GetHovers/GetHovers.ts'
import type { HoverSection } from '../HoverSection/HoverSection.ts'
import type { VirtualDomNode } from '../VirtualDomNode/VirtualDomNode.ts'
import * as Assert from '../Assert/Assert.ts'
import { diagnosticContainsPosition } from '../DiagnosticContainsPosition/DiagnosticContainsPosition.ts'
import * as GetWordAt from '../EditorCommand/EditorCommandGetWordAt.ts'
import * as EditorPosition from '../EditorCommand/EditorCommandPosition.ts'
import * as Editors from '../EditorStates/EditorStates.ts'
import * as GetDiagnosticHoverText from '../GetDiagnosticHoverText/GetDiagnosticHoverText.ts'
import * as GetHovers from '../GetHovers/GetHovers.ts'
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

const hoverDocumentationTextStyle: TextStyle = {
  charWidth: 0,
  fontFamily: hoverDocumentationFontFamily,
  fontSize: hoverDocumentationFontSize,
  fontWeight: 400,
  isMonoSpaceFont: false,
  letterSpacing: 0,
}

const measureDocumentationWidth = async (documentationText: string, hasCodeBlock: boolean, tabSize: number): Promise<number> => {
  const width = await measureLongestLine(documentationText, hoverDocumentationTextStyle, tabSize)
  return hasCodeBlock ? width + codeBlockHorizontalChrome : width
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

interface MeasuredHoverSection extends HoverSection {
  readonly displayString: string
  readonly documentation: string
  // What the hover displays, not the markdown source: link URLs and code fences are not rendered as text.
  readonly documentationText: string
  readonly hasCodeBlock: boolean
}

const getHoverSection = async (hover: HoverResult): Promise<MeasuredHoverSection> => {
  const { displayString, displayStringLanguageId, documentation, documentationFormat } = hover
  const tokenizerPath = ''
  const lineInfos = displayString
    ? await TokenizeCodeBlock.tokenizeCodeBlock(displayString, displayStringLanguageId || fallbackDisplayStringLanguageId, tokenizerPath)
    : []
  const isPlainText = documentationFormat === 'plaintext'
  const documentationVirtualDom = documentation
    ? isPlainText
      ? getPlainTextVirtualDom(documentation)
      : await getMarkdownDocumentationVirtualDom(documentation)
    : []
  return {
    displayString,
    documentation,
    documentationText: isPlainText ? documentation : GetRenderedMarkdownText.getRenderedMarkdownText(documentationVirtualDom),
    documentationVirtualDom,
    hasCodeBlock: documentationVirtualDom.some((node) => node.type === VirtualDomElements.Pre),
    lineInfos,
  }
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
  const hovers = GetHovers.getHovers(hover)
  if (hovers.length === 0 && matchingDiagnostics.length === 0) {
    return undefined
  }
  const sections = await Promise.all(hovers.map(getHoverSection))
  const wordPart = GetWordAt.getWordBefore(editor, rowIndex, columnIndex)
  const wordStart = columnIndex - wordPart.length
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
  // The width follows the longest line of each part, so short hovers are not padded to the maximum.
  // Lines wider than the maximum wrap, and their height is measured at the maximum width below.
  const longestLineWidths = await Promise.all([
    diagnosticText ? measureLongestLine(diagnosticText, editorTextStyle, tabSize) : 0,
    ...sections.flatMap(({ displayString, documentationText, hasCodeBlock }) => [
      displayString ? measureLongestLine(displayString, editorTextStyle, tabSize) : 0,
      documentationText ? measureDocumentationWidth(documentationText, hasCodeBlock, tabSize) : 0,
    ]),
  ])
  const contentWidth = Math.max(...longestLineWidths)
  const width = Math.min(
    maximumHoverWidth,
    Math.max(minimumHoverWidth, Math.ceil(contentWidth * (1 + measurementMarginRatio)) + hoverHorizontalChrome + measurementSlack),
  )
  const innerWidth = width - hoverHorizontalChrome
  const getSectionHeight = async (section: MeasuredHoverSection, index: number): Promise<number> => {
    const { displayString, documentation, documentationText, hasCodeBlock } = section
    const documentationHeight = documentation
      ? (await MeasureTextHeight.measureTextBlockHeight(
          documentationText,
          hoverDocumentationFontFamily,
          hoverDocumentationFontSize,
          hoverDocumentationLineHeight,
          hasCodeBlock ? innerWidth - codeBlockHorizontalChrome : innerWidth,
        )) + 11
      : 0
    const measuredDisplayStringHeight = displayString
      ? await MeasureTextHeight.measureTextBlockHeight(displayString, editor.fontFamily, editor.fontSize, `${editor.rowHeight}px`, innerWidth)
      : 0
    const displayStringHeight = displayString
      ? measuredDisplayStringHeight + (measuredDisplayStringHeight > editor.rowHeight ? editor.rowHeight : 0) + 12
      : 0
    // Documentation that starts an additional section has a border above it.
    const separatorHeight = !displayString && index > 0 ? 1 : 0
    return documentationHeight + displayStringHeight + separatorHeight
  }
  const sectionHeights = await Promise.all(sections.map(getSectionHeight))
  const diagnosticsHeight = diagnosticText
    ? (await MeasureTextHeight.measureTextBlockHeight(diagnosticText, editor.fontFamily, editor.fontSize, `${editor.rowHeight}px`, innerWidth)) +
      GetDiagnosticHoverText.diagnosticHoverChromeHeight
    : 0
  const contentHeight = sectionHeights.reduce((total, sectionHeight) => total + sectionHeight, diagnosticsHeight)
  const height = Math.min(contentHeight || 20, maximumHeight, editor.height)
  const x = Math.max(editor.x, Math.min(EditorPosition.x(editor, rowIndex, wordStart), editor.x + editor.width - width))
  const rowBottom = EditorPosition.y(editor, rowIndex, wordStart)
  const y = rowBottom + height <= editor.y + editor.height ? rowBottom : Math.max(editor.y, rowBottom - editor.rowHeight - height)
  const [firstSection, ...otherSections] = sections
  return {
    additionalSections: otherSections.map(({ documentationVirtualDom, lineInfos }): HoverSection => ({ documentationVirtualDom, lineInfos })),
    documentation: firstSection?.documentation ?? '',
    documentationVirtualDom: firstSection?.documentationVirtualDom ?? [],
    height,
    lineInfos: firstSection?.lineInfos ?? [],
    matchingDiagnostics,
    width,
    x,
    y,
  }
}
