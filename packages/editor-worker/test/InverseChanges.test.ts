import { expect, test } from '@jest/globals'
import * as InverseChanges from '../src/parts/InverseChanges/InverseChanges.ts'
import * as TextDocument from '../src/parts/TextDocument/TextDocument.ts'

const createChange = (
  startRow: number,
  startColumn: number,
  endRow: number,
  endColumn: number,
  deleted: readonly string[],
  inserted: readonly string[],
) => ({
  deleted,
  end: { columnIndex: endColumn, rowIndex: endRow },
  inserted,
  start: { columnIndex: startColumn, rowIndex: startRow },
})

const lines = ['one', 'two', 'three', 'four', 'five']

test.each([
  [
    'added lines',
    [createChange(0, 0, 0, 0, [''], ['import', '']), createChange(2, 0, 2, 5, ['three'], ['3']), createChange(4, 4, 4, 4, [''], ['', 'end'])],
  ],
  [
    'removed lines',
    [createChange(0, 1, 1, 1, ['ne', 't'], ['']), createChange(3, 0, 4, 2, ['four', 'fi'], ['x']), createChange(4, 2, 4, 3, ['e'], ['e', 'y'])],
  ],
  ['last change first', [createChange(4, 0, 4, 0, [''], ['', '']), createChange(1, 0, 1, 0, [''], ['', ''])]],
  ['several changes in a line', [createChange(2, 0, 2, 1, ['t'], ['ab']), createChange(2, 3, 2, 4, ['r'], [''])]],
  ['a single change', [createChange(1, 0, 2, 5, ['two', 'three'], ['a', 'b', 'c'])]],
])('inverseChanges - restores the document: %s', (_name, changes) => {
  const document = { lines, numberOfVisibleLines: 10 }
  const newLines = TextDocument.applyEdits(document, changes)
  expect(newLines).not.toStrictEqual(lines)
  const undoDocument = { lines: newLines, numberOfVisibleLines: 10 }
  expect(TextDocument.applyEdits(undoDocument, InverseChanges.inverseChanges(changes))).toStrictEqual(lines)
})
