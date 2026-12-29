import type { EditorGutterDecoration } from '../EditorGutterDecoration/EditorGutterDecoration.ts'

export const getGutterInfos = (
  minLineY: number,
  maxLineY: number,
  breakPoints: readonly number[],
  showLineNumbers = true,
  lineIndices?: readonly number[],
  lightBulbRowIndex = -1,
  gutterDecorations: readonly EditorGutterDecoration[] = [],
  firstVisiblePartIndex = 0,
): readonly any[] => {
  const gutterInfos = []
  const rows = lineIndices || Array.from({ length: maxLineY - minLineY }, (_, index) => minLineY + index)
  for (const [index, rowIndex] of rows.entries()) {
    if (rowIndex < 0) {
      gutterInfos.push({ isMergeConflictActions: true, lineNumber: 0, showLineNumber: false })
      continue
    }
    const lineNumber = rowIndex + 1
    const isContinuation = index === 0 ? firstVisiblePartIndex > 0 : rows[index - 1] === rowIndex
    if (isContinuation) {
      // Command buttons belong to the first visual line of a wrapped row only.
      const continuationDecorations = gutterDecorations.filter((decoration) => decoration.rowIndex === rowIndex && decoration.type !== 'command')
      gutterInfos.push(continuationDecorations.length > 0 ? { gutterDecorations: continuationDecorations, lineNumber, showLineNumber: false } : '')
      continue
    }
    const isBreakpoint = breakPoints.includes(rowIndex)
    const isLightBulb = rowIndex === lightBulbRowIndex
    const rowDecorations = gutterDecorations.filter((decoration) => decoration.rowIndex === rowIndex)
    if (isLightBulb) {
      gutterInfos.push({ ...(rowDecorations.length > 0 && { gutterDecorations: rowDecorations }), isBreakpoint, isLightBulb: true, lineNumber })
    } else if (isBreakpoint) {
      gutterInfos.push({ ...(rowDecorations.length > 0 && { gutterDecorations: rowDecorations }), isBreakpoint: true, lineNumber })
    } else if (rowDecorations.length > 0) {
      gutterInfos.push({ gutterDecorations: rowDecorations, lineNumber, showLineNumber: showLineNumbers })
    } else {
      gutterInfos.push(showLineNumbers ? lineNumber : '')
    }
  }
  return gutterInfos
}
