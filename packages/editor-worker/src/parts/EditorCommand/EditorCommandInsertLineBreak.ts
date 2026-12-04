import * as Editor from '../Editor/Editor.ts'
import * as EditOrigin from '../EditOrigin/EditOrigin.ts'
import * as EditorSelection from '../EditorSelection/EditorSelection.ts'
import { getIndentString } from '../GetIndentString/GetIndentString.ts'
import * as GetSelectionPairs from '../GetSelectionPairs/GetSelectionPairs.ts'
import * as Languages from '../Languages/Languages.ts'
import * as TextDocument from '../TextDocument/TextDocument.ts'

const getIncreaseIndentRegex = (languageConfiguration: any): RegExp | undefined => {
  if (
    languageConfiguration?.indentationRules?.increaseIndentPattern &&
    typeof languageConfiguration.indentationRules.increaseIndentPattern === 'string'
  ) {
    const regex = new RegExp(languageConfiguration.indentationRules.increaseIndentPattern)
    return regex
  }
  return undefined
}

const shouldIncreaseIndent = (before: any, increaseIndentRegex: any) => {
  if (!increaseIndentRegex) {
    return false
  }
  return increaseIndentRegex.test(before)
}

const getChanges = (lines: string[], selections: any, languageConfiguration: any, indentUnit: string) => {
  const changes: any[] = []
  const selectionChanges: any[] = []
  const increaseIndentRegex = getIncreaseIndentRegex(languageConfiguration)
  for (let i = 0; i < selections.length; i += 4) {
    const [selectionStartRow, selectionStartColumn, selectionEndRow, selectionEndColumn] = GetSelectionPairs.getSelectionPairs(selections, i)
    const start = {
      columnIndex: selectionStartColumn,
      rowIndex: selectionStartRow,
    }
    const end = {
      columnIndex: selectionEndColumn,
      rowIndex: selectionEndRow,
    }
    const range = {
      end,
      start,
    }

    if (EditorSelection.isEmpty(selectionStartRow, selectionStartColumn, selectionEndRow, selectionEndColumn)) {
      const line = lines[selectionStartRow]
      const before = line.slice(0, selectionStartColumn)
      const after = line.slice(selectionStartColumn)
      const indent = TextDocument.getIndent(before)
      if (shouldIncreaseIndent(before, increaseIndentRegex)) {
        const inserted = after ? ['', indent + indentUnit, indent] : ['', indent + indentUnit]
        changes.push({
          deleted: TextDocument.getSelectionText({ lines }, range),
          end: end,
          inserted,
          origin: EditOrigin.InsertLineBreak,
          start: start,
        })
        selectionChanges.push(selectionStartRow + 1, indent.length + indentUnit.length, selectionStartRow + 1, indent.length + indentUnit.length)
      } else {
        changes.push({
          deleted: TextDocument.getSelectionText({ lines }, range),
          end: end,
          inserted: ['', indent],
          origin: EditOrigin.InsertLineBreak,
          start: start,
        })
        selectionChanges.push(selectionStartRow + 1, indent.length, selectionStartRow + 1, indent.length)
      }
    } else {
      changes.push({
        deleted: TextDocument.getSelectionText({ lines }, range),
        end: end,
        inserted: ['', ''],
        origin: EditOrigin.InsertLineBreak,
        start: start,
      })
      selectionChanges.push(selectionStartRow + 1, 0, selectionStartRow + 1, 0)
    }
  }
  return { changes, selectionChanges: new Uint32Array(selectionChanges) }
}

export const insertLineBreak = async (editor: any) => {
  const { lines, selections } = editor
  const languageConfiguration = await Languages.getLanguageConfiguration(editor)
  const { changes, selectionChanges } = getChanges(lines, selections, languageConfiguration, getIndentString(editor))
  return Editor.scheduleDocumentAndCursorsSelections(editor, changes, { selectionChanges })
}
