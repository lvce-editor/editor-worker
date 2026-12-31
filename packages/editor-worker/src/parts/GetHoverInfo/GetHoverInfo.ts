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
const hoverWidth = 600
const maximumHeight = 300
const hoverDocumentationWidth = hoverWidth - 18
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
  const documentationHeight = documentation
    ? await MeasureTextHeight.measureTextBlockHeight(
        documentationText,
        hoverDocumentationFontFamily,
        hoverDocumentationFontSize,
        hoverDocumentationLineHeight,
        hoverDocumentationWidth,
      )
    : 0
  const measuredDisplayStringHeight = displayString
    ? await MeasureTextHeight.measureTextBlockHeight(
        displayString,
        editor.fontFamily,
        editor.fontSize,
        `${editor.rowHeight}px`,
        hoverDocumentationWidth,
      )
    : 0
  const displayStringHeight = displayString
    ? measuredDisplayStringHeight + (measuredDisplayStringHeight > editor.rowHeight ? editor.rowHeight : 0) + 12
    : 0
  // Each diagnostic starts on its own line in the hover, so measure the same text in the same layout.
  const diagnosticText = matchingDiagnostics.map(GetDiagnosticHoverText.getDiagnosticHoverText).join('\n')
  const diagnosticsHeight = diagnosticText
    ? (await MeasureTextHeight.measureTextBlockHeight(
        diagnosticText,
        editor.fontFamily,
        editor.fontSize,
        `${editor.rowHeight}px`,
        hoverDocumentationWidth,
      )) + GetDiagnosticHoverText.diagnosticHoverChromeHeight
    : 0
  const height = Math.min(
    diagnosticsHeight + displayStringHeight + (documentation ? documentationHeight + 11 : 0) || 20,
    maximumHeight,
    editor.height,
  )
  const x = Math.max(editor.x, Math.min(EditorPosition.x(editor, rowIndex, wordStart), editor.x + editor.width - hoverWidth))
  const rowBottom = EditorPosition.y(editor, rowIndex, wordStart)
  const y = rowBottom + height <= editor.y + editor.height ? rowBottom : Math.max(editor.y, rowBottom - editor.rowHeight - height)
  return {
    documentation,
    documentationVirtualDom,
    height,
    lineInfos,
    matchingDiagnostics,
    x,
    y,
  }
}
