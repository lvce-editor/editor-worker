import type { EditorState } from '../State/State.ts'
import type { VirtualDomNode } from '../VirtualDomNode/VirtualDomNode.ts'
import * as EditorFolding from '../EditorFolding/EditorFolding.ts'
import * as EditorViewRows from '../EditorViewRows/EditorViewRows.ts'
import * as GetX from '../GetX/GetX.ts'
import * as VirtualDomElements from '../VirtualDomElements/VirtualDomElements.ts'
import { getActiveRanges } from './LinkedEditing.ts'

const emptyDom: readonly VirtualDomNode[] = []

export const getLinkedEditingVirtualDom = async (editor: EditorState): Promise<readonly VirtualDomNode[]> => {
  const ranges = getActiveRanges(editor)
  if (!ranges) {
    return emptyDom
  }
  const { deltaY, foldingRanges = [], itemHeight, lines, maxLineY, minLineY, rowHeight, viewLineIndices } = editor
  const visibleRows = editor.visibleLineIndices || Array.from({ length: Math.max(0, maxLineY - minLineY) }, (_, index) => minLineY + index)
  const getVisualRow = (row: number): number =>
    viewLineIndices ? EditorViewRows.getVisualRowForDocumentRow(row, viewLineIndices) : EditorFolding.getVisualRowForDocumentRow(row, foldingRanges)
  const startVisualRow = itemHeight ? Math.floor(deltaY / itemHeight) : getVisualRow(minLineY)
  const dom: VirtualDomNode[] = []
  for (const { endColumnIndex, rowIndex, startColumnIndex } of ranges) {
    if (!visibleRows.includes(rowIndex)) {
      continue
    }
    const getX = (column: number): Promise<number> =>
      GetX.getX(
        lines[rowIndex],
        column,
        editor.fontWeight,
        editor.fontSize,
        editor.fontFamily,
        editor.isMonospaceFont,
        editor.letterSpacing,
        editor.tabSize,
        0,
        Infinity,
        editor.charWidth,
        -(editor.deltaX || 0),
      )
    const left = await getX(startColumnIndex)
    const right = await getX(endColumnIndex)
    dom.push({
      childCount: 0,
      className: 'LinkedEditingRange',
      height: rowHeight,
      left,
      top: (getVisualRow(rowIndex) - startVisualRow) * rowHeight,
      type: VirtualDomElements.Div,
      width: Math.max(1, right - left),
    })
  }
  return dom
}
