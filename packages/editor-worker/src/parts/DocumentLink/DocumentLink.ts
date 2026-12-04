export interface DocumentLink {
  readonly columnIndex: number
  readonly endColumnIndex: number
  readonly endRowIndex: number
  readonly rowIndex: number
  readonly target: string
  readonly tooltip?: string
}
