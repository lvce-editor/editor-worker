import type { EditorState } from '../State/State.ts'
import type { VirtualDomNode } from '../VirtualDomNode/VirtualDomNode.ts'
import * as GetX from '../GetX/GetX.ts'
import * as VirtualDomElements from '../VirtualDomElements/VirtualDomElements.ts'
import * as VisualPosition from '../VisualPosition/VisualPosition.ts'
import { getActiveRanges } from './LinkedEditing.ts'

const emptyDom: readonly VirtualDomNode[] = []

export const getLinkedEditingVirtualDom = async (editor: EditorState): Promise<readonly VirtualDomNode[]> => {
  const ranges = getActiveRanges(editor)
  if (!ranges) {
    return emptyDom
  }
  const { deltaY, itemHeight, maxLineY, minLineY, rowHeight } = editor
  const visibleRows = editor.visibleLineIndices || Array.from({ length: Math.max(0, maxLineY - minLineY) }, (_, index) => minLineY + index)
  const startVisualRow = itemHeight ? Math.floor(deltaY / itemHeight) : VisualPosition.getVisualRow(editor, minLineY)
  const dom: VirtualDomNode[] = []
  for (const { endColumnIndex, rowIndex, startColumnIndex } of ranges) {
    if (!visibleRows.includes(rowIndex)) {
      continue
    }
    const getX = (text: string, column: number): Promise<number> =>
      GetX.getX(
        text,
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
    const parts = VisualPosition.getRangeParts(editor, rowIndex, startColumnIndex, endColumnIndex)
    for (const { endColumn, startColumn, text, visualRow } of parts) {
      const left = await getX(text, startColumn)
      const right = await getX(text, endColumn)
      dom.push({
        childCount: 0,
        className: 'LinkedEditingRange',
        height: rowHeight,
        left,
        top: (visualRow - startVisualRow) * rowHeight,
        type: VirtualDomElements.Div,
        width: Math.max(1, right - left),
      })
    }
  }
  return dom
}
