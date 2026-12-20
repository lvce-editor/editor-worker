import type { EditorTextDecoration } from '../EditorTextDecoration/EditorTextDecoration.ts'

const isEqualDecoration = (a: EditorTextDecoration, b: EditorTextDecoration): boolean => {
  return (
    a.color === b.color &&
    a.startRowIndex === b.startRowIndex &&
    a.startColumnIndex === b.startColumnIndex &&
    a.endRowIndex === b.endRowIndex &&
    a.endColumnIndex === b.endColumnIndex &&
    a.thickness === b.thickness
  )
}

export const areTextDecorationsEqual = (
  oldDecorations: readonly EditorTextDecoration[] | undefined,
  newDecorations: readonly EditorTextDecoration[],
): oldDecorations is readonly EditorTextDecoration[] => {
  if (!oldDecorations || oldDecorations.length !== newDecorations.length) {
    return false
  }
  for (let i = 0; i < newDecorations.length; i++) {
    if (!isEqualDecoration(oldDecorations[i], newDecorations[i])) {
      return false
    }
  }
  return true
}
