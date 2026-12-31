import * as GetDiagnosticHoverDetail from '../GetDiagnosticHoverDetail/GetDiagnosticHoverDetail.ts'

interface DiagnosticHoverText {
  readonly code?: number | string
  readonly message: string
  readonly source?: string
}

// The diagnostic block has 4px padding above and below its text. Borders are outside the content box that is measured.
export const diagnosticHoverChromeHeight = 8

// The text shown in a diagnostic hover. Missing source or code is omitted instead of rendering as "undefined".
export const getDiagnosticHoverText = (diagnostic: DiagnosticHoverText): string => {
  const detail = GetDiagnosticHoverDetail.getDiagnosticHoverDetail(diagnostic)
  return detail ? `${diagnostic.message} ${detail}` : diagnostic.message
}
