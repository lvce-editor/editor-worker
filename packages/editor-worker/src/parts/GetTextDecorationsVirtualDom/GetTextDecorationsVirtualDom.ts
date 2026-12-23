import type { EditorState } from '../State/State.ts'
import type { VirtualDomNode } from '../VirtualDomNode/VirtualDomNode.ts'
import * as GetX from '../GetX/GetX.ts'
import { mergeClassNames } from '../MergeClassNames/MergeClassNames.ts'
import * as VirtualDomElements from '../VirtualDomElements/VirtualDomElements.ts'
import * as VisualPosition from '../VisualPosition/VisualPosition.ts'

export const getTextDecorationsVirtualDom = async (editor: EditorState): Promise<readonly VirtualDomNode[]> => {
  const dom: VirtualDomNode[] = []
  const { deltaY, itemHeight, lines, maxLineY, minLineY, rowHeight, textDecorations = [] } = editor
  const visibleRows = editor.visibleLineIndices || Array.from({ length: Math.max(0, maxLineY - minLineY) }, (_, index) => minLineY + index)
  const startVisualRow = itemHeight ? Math.floor(deltaY / itemHeight) : VisualPosition.getVisualRow(editor, minLineY)
  for (const [decorationIndex, decoration] of textDecorations.entries()) {
    const { endColumnIndex, endRowIndex, startColumnIndex, startRowIndex, thickness = 2 } = decoration
    const addRow = async (row: number): Promise<void> => {
      if (row < startRowIndex || row > endRowIndex || row >= lines.length) {
        return
      }
      const start = row === startRowIndex ? startColumnIndex : 0
      const end = row === endRowIndex ? endColumnIndex : lines[row].length
      if (end <= start) {
        return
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
      const parts = VisualPosition.getRangeParts(editor, row, start, end)
      for (const { endColumn, startColumn, text, visualRow } of parts) {
        const x = await getX(text, startColumn)
        const endX = await getX(text, endColumn)
        const left = Math.max(0, x)
        const right = Math.min(editor.width - (editor.gutterWidth || 0), endX)
        if (right <= left) {
          continue
        }
        dom.push({
          childCount: 0,
          className: mergeClassNames('EditorTextDecoration', `EditorTextDecoration${decorationIndex}`),
          height: thickness,
          left,
          top: (visualRow - startVisualRow + 1) * rowHeight - thickness,
          type: VirtualDomElements.Div,
          width: right - left,
        })
      }
    }
    for (const row of visibleRows) {
      await addRow(row)
    }
  }
  return dom
}
