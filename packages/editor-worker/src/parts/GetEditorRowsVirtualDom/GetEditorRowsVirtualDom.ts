import type { CodeLensRows } from '../EditorCodeLens/EditorCodeLens.ts'
import type { VirtualDomNode } from '../VirtualDomNode/VirtualDomNode.ts'
import * as Bidi from '../Bidi/Bidi.ts'
import * as ClassNames from '../ClassNames/ClassNames.ts'
import { DiagnosticTag } from '../Diagnostic/Diagnostic.ts'
import * as DomEventListenerFunctions from '../DomEventListenerFunctions/DomEventListenerFunctions.ts'
import * as EditorStrings from '../EditorStrings/EditorStrings.ts'
import * as EditorViewRows from '../EditorViewRows/EditorViewRows.ts'
import { getCachedEditorRowVirtualDom } from '../GetCachedEditorRowVirtualDom/GetCachedEditorRowVirtualDom.ts'
import * as GetHorizontalVisibleRange from '../GetHorizontalVisibleRange/GetHorizontalVisibleRange.ts'
import * as MergeClassNames from '../MergeClassNames/MergeClassNames.ts'
import * as Px from '../Px/Px.ts'
import * as VirtualDomElements from '../VirtualDomElements/VirtualDomElements.ts'
import { text } from '../VirtualDomHelpers/VirtualDomHelpers.ts'

const editorLineDecorationNode: VirtualDomNode = {
  childCount: 1,
  className: ClassNames.EditorLineDecoration,
  type: VirtualDomElements.Span,
}

const codeLensIndentationNode: VirtualDomNode = {
  childCount: 1,
  className: 'EditorCodeLensIndentation',
  type: VirtualDomElements.Span,
}

const codeLensSeparatorNode: VirtualDomNode = {
  childCount: 1,
  className: 'EditorCodeLensSeparator',
  type: VirtualDomElements.Span,
}

const mergeConflictActions = [
  { action: 'current', label: 'Accept Current Change' },
  { action: 'incoming', label: 'Accept Incoming Change' },
  { action: 'both', label: 'Accept Both Changes' },
] as const

const getUnnecessaryRanges = (
  diagnostics: readonly any[],
  rowIndex: number,
  textLength: number,
  visibleStartColumn: number,
  line: string,
  hasLine: boolean,
  tabSize: number,
  segments?: readonly number[],
): readonly { readonly start: number; readonly end: number }[] => {
  const visibleStart = hasLine
    ? GetHorizontalVisibleRange.getHorizontalDisplayColumn(line, visibleStartColumn, tabSize, segments)
    : visibleStartColumn
  const ranges: { start: number; end: number }[] = []
  for (const diagnostic of diagnostics) {
    if (!diagnostic.tags?.includes(DiagnosticTag.Unnecessary) || rowIndex < diagnostic.rowIndex || rowIndex > diagnostic.endRowIndex) {
      continue
    }
    const diagnosticStart = rowIndex === diagnostic.rowIndex ? diagnostic.columnIndex : 0
    const diagnosticEnd = rowIndex === diagnostic.endRowIndex ? diagnostic.endColumnIndex : line.length
    const startColumn = hasLine ? GetHorizontalVisibleRange.getHorizontalDisplayColumn(line, diagnosticStart, tabSize, segments) : diagnosticStart
    const endColumn = hasLine ? GetHorizontalVisibleRange.getHorizontalDisplayColumn(line, diagnosticEnd, tabSize, segments) : diagnosticEnd
    const start = Math.max(0, startColumn - visibleStart)
    const end = Math.min(textLength, endColumn - visibleStart)
    if (start < end) {
      ranges.push({ end, start })
    }
  }
  return ranges.toSorted((left, right) => left.start - right.start)
}

const getTokenParts = (
  textInfos: any,
  ranges: readonly { readonly start: number; readonly end: number }[],
): readonly { readonly className: string; readonly text: string }[] => {
  const parts: { className: string; text: string }[] = []
  if (ranges.length === 0) {
    for (let index = 0; index < textInfos.length; index += 2) {
      if (textInfos[index].length > 0) {
        parts.push({ className: textInfos[index + 1], text: textInfos[index] })
      }
    }
    return parts
  }
  let offset = 0
  for (let index = 0; index < textInfos.length; index += 2) {
    const tokenText = textInfos[index]
    const tokenClassName = textInfos[index + 1]
    const tokenEnd = offset + tokenText.length
    const boundaries = new Set([offset, tokenEnd])
    for (const range of ranges) {
      if (range.start > offset && range.start < tokenEnd) {
        boundaries.add(range.start)
      }
      if (range.end > offset && range.end < tokenEnd) {
        boundaries.add(range.end)
      }
    }
    const sortedBoundaries = [...boundaries].toSorted((left, right) => left - right)
    for (let boundaryIndex = 0; boundaryIndex < sortedBoundaries.length - 1; boundaryIndex++) {
      const start = sortedBoundaries[boundaryIndex]
      const end = sortedBoundaries[boundaryIndex + 1]
      const unnecessary = ranges.some((range) => start >= range.start && end <= range.end)
      parts.push({
        className: unnecessary ? MergeClassNames.mergeClassNames(tokenClassName, 'EditorTokenUnnecessary') : tokenClassName,
        text: tokenText.slice(start - offset, end - offset),
      })
    }
    offset = tokenEnd
  }
  return parts
}

const addMergeConflictActions = (dom: VirtualDomNode[], rowIndex: number): void => {
  dom.push({
    childCount: mergeConflictActions.length,
    className: 'MergeConflictActions',
    'data-rowIndex': rowIndex,
    onMouseDown: DomEventListenerFunctions.HandleMergeConflictActionsMouseDown,
    type: VirtualDomElements.Div,
  })
  for (const { action, label } of mergeConflictActions) {
    dom.push(
      {
        ariaLabel: EditorStrings.mergeConflictActionAtLine(label, rowIndex + 1),
        childCount: 1,
        className: 'MergeConflictAction',
        'data-action': action,
        'data-rowIndex': rowIndex,
        onClick: DomEventListenerFunctions.HandleMergeConflictActionClick,
        title: label,
        type: VirtualDomElements.Button,
      },
      text(label),
    )
  }
}

// Indentation is rendered as spaces in the editor's monospace font so it lines up with the code below, expanding tabs to tab stops.
const getCodeLensIndentation = (line: string | undefined, tabSize: number): string => {
  const whitespace = line?.match(/^[ \t]*/)?.[0] ?? ''
  let indentation = ''
  for (const character of whitespace) {
    indentation += character === '\t' ? ' '.repeat(tabSize - (indentation.length % tabSize)) : ' '
  }
  return indentation
}

const addCodeLenses = (dom: VirtualDomNode[], codeLensRows: CodeLensRows, rowIndex: number, line: string | undefined, tabSize: number): void => {
  const lenses = codeLensRows[rowIndex] ?? []
  const indentation = getCodeLensIndentation(line, tabSize)
  dom.push({
    childCount: lenses.length + Math.max(0, lenses.length - 1) + (indentation ? 1 : 0),
    className: 'EditorCodeLenses',
    onMouseDown: DomEventListenerFunctions.HandleHoverMouseDown,
    onPointerDown: DomEventListenerFunctions.HandleCodeLensPointerDown,
    type: VirtualDomElements.Div,
  })
  if (indentation) {
    dom.push(codeLensIndentationNode, text(indentation))
  }
  for (const [index, { action, id, label }] of lenses.entries()) {
    if (index > 0) {
      dom.push(codeLensSeparatorNode, text(' | '))
    }
    dom.push(
      action
        ? {
            childCount: 1,
            className: 'EditorCodeLensAction',
            'data-action': String(id),
            'data-rowIndex': rowIndex,
            onClick: DomEventListenerFunctions.HandleCodeLensClick,
            title: label,
            type: VirtualDomElements.Button,
          }
        : { childCount: 1, className: 'EditorCodeLens', title: label, type: VirtualDomElements.Span },
      text(label),
    )
  }
}

export const getEditorRowsVirtualDom = (
  textInfos: any,
  differences: any,
  {
    charWidth = 1,
    codeLensRows = {},
    deltaX = 0,
    diagnostics = [],
    endOfLineDecorations = [],
    highlightedLine = -1,
    horizontalVirtualizationThreshold = 500,
    horizontalVisibleRanges = [],
    lineNumbers = true,
    lines = [],
    problemsHighlightedRow = -1,
    rtl = false,
    tabSize = 2,
    visibleLineIndices = [],
    visibleViewLineIndices = [],
    width = Infinity,
  }: {
    readonly lineNumbers?: boolean
    readonly highlightedLine?: number
    readonly visibleLineIndices?: readonly number[]
    readonly endOfLineDecorations?: readonly { readonly rowIndex: number; readonly text: string }[]
    readonly visibleViewLineIndices?: readonly number[]
    readonly problemsHighlightedRow?: number
    readonly diagnostics?: readonly any[]
    readonly deltaX?: number
    readonly width?: number
    readonly charWidth?: number
    readonly tabSize?: number
    readonly lines?: readonly string[]
    readonly horizontalVirtualizationThreshold?: number | undefined
    readonly horizontalVisibleRanges?:
      | readonly {
          readonly end: number
          readonly rowIndex: number
          readonly segments?: readonly number[]
          readonly start: number
        }[]
      | undefined
    readonly rtl?: boolean | undefined
    readonly codeLensRows?: CodeLensRows | undefined
  } = {},
): readonly VirtualDomNode[] => {
  const dom: VirtualDomNode[] = []
  const actualViewRows =
    visibleViewLineIndices.length === 0
      ? Array.from({ length: textInfos.length }, (_, index) => visibleLineIndices[index] ?? index)
      : visibleViewLineIndices
  let textInfoIndex = 0
  for (const viewRow of actualViewRows) {
    if (EditorViewRows.isCodeLensRow(viewRow)) {
      const codeLensRowIndex = EditorViewRows.getCodeLensRowIndex(viewRow)
      addCodeLenses(dom, codeLensRows, codeLensRowIndex, lines[codeLensRowIndex], tabSize)
      continue
    }
    if (EditorViewRows.isMergeConflictActionsRow(viewRow)) {
      addMergeConflictActions(dom, EditorViewRows.getMergeConflictRowIndex(viewRow))
      continue
    }
    const textInfo = textInfos[textInfoIndex]
    const difference = differences[textInfoIndex]
    const rowIndex = viewRow
    let className = ClassNames.EditorRow
    if (rowIndex === highlightedLine) {
      className = MergeClassNames.mergeClassNames(className, ClassNames.EditorRowHighlighted)
    }
    if (rowIndex === problemsHighlightedRow) {
      className = MergeClassNames.mergeClassNames(className, 'EditorProblemsHighlightedRow')
    }
    if (!rtl && diagnostics.length === 0 && endOfLineDecorations.length === 0) {
      dom.push(...getCachedEditorRowVirtualDom(textInfo, difference, className))
      textInfoIndex++
      continue
    }
    const line = lines[rowIndex] || ''
    // A wrapped line has one range for each of its rows.
    const visibleRange =
      (horizontalVisibleRanges[textInfoIndex]?.rowIndex === rowIndex && horizontalVisibleRanges[textInfoIndex]) ||
      horizontalVisibleRanges.find((range) => range.rowIndex === rowIndex) ||
      GetHorizontalVisibleRange.getHorizontalVisibleRange(line, deltaX, width, charWidth, tabSize, horizontalVirtualizationThreshold)
    const rowDecorations = endOfLineDecorations.filter(
      (decoration) => decoration.rowIndex === rowIndex && (!lines[rowIndex] || visibleRange.end >= line.length),
    )
    let rowTextLength = 0
    for (let index = 0; index < textInfo.length; index += 2) {
      rowTextLength += textInfo[index].length
    }
    const tokenParts = getTokenParts(
      textInfo,
      getUnnecessaryRanges(
        diagnostics,
        rowIndex,
        rowTextLength,
        visibleRange.start,
        line,
        lines[rowIndex] !== undefined,
        tabSize,
        visibleRange.segments,
      ),
    )
    const bidiText = rtl && Bidi.isBidi(line || tokenParts.map((part) => part.text).join(''), rtl) ? tokenParts.map((part) => part.text).join('') : ''
    const runs = bidiText ? Bidi.getRuns(bidiText) : undefined
    dom.push({
      childCount: (runs?.length ?? tokenParts.length) + rowDecorations.length,
      className,
      translate: difference === 0 ? '' : Px.px(difference),
      type: VirtualDomElements.Div,
    })
    if (runs) {
      for (const run of runs) {
        let offset = 0
        const parts = []
        for (const part of tokenParts) {
          const start = Math.max(run.start, offset)
          const end = Math.min(run.end, offset + part.text.length)
          if (start < end) {
            parts.push({ className: part.className, text: part.text.slice(start - offset, end - offset) })
          }
          offset += part.text.length
        }
        dom.push({
          childCount: parts.length,
          className: run.level % 2 ? 'EditorBidiRun EditorBidiRunRtl' : 'EditorBidiRun',
          type: VirtualDomElements.Span,
        })
        for (const part of parts) {
          dom.push({ childCount: 1, className: part.className, type: VirtualDomElements.Span }, text(part.text))
        }
      }
    } else
      for (const { className, text: tokenText } of tokenParts) {
        dom.push(
          {
            childCount: 1,
            className,
            type: VirtualDomElements.Span,
          },
          text(tokenText),
        )
      }
    for (const decoration of rowDecorations) {
      dom.push(editorLineDecorationNode, text(decoration.text))
    }
    textInfoIndex++
  }
  return dom
}
