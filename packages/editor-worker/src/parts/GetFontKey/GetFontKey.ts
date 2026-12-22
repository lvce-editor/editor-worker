interface FontState {
  readonly charWidth: number
  readonly fontFamily: string
  readonly fontSize: number
  readonly fontWeight: number
  readonly isMonospaceFont: boolean
  readonly letterSpacing: number
  readonly rtl?: boolean
  readonly tabSize: number
}

// Identifies every setting that affects measured text widths.
export const getFontKey = ({ charWidth, fontFamily, fontSize, fontWeight, isMonospaceFont, letterSpacing, rtl, tabSize }: FontState): string =>
  JSON.stringify([charWidth, fontFamily, fontSize, fontWeight, isMonospaceFont, letterSpacing, rtl, tabSize])
