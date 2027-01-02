export interface Hover {
  readonly displayString: string
  readonly displayStringLanguageId: string
  readonly documentation: string
  readonly documentationFormat: unknown
}

const getString = (value: unknown): string => {
  return typeof value === 'string' ? value : ''
}

const toHover = (value: any): Hover => {
  return {
    displayString: getString(value?.displayString),
    displayStringLanguageId: getString(value?.displayStringLanguageId),
    documentation: getString(value?.documentation),
    documentationFormat: value?.documentationFormat,
  }
}

const hasContent = ({ displayString, documentation }: Hover): boolean => {
  return displayString.trim() !== '' || documentation.trim() !== ''
}

// The extension management worker returns the hover of the first extension. When more extensions
// have a hover, it has them in `additionalHovers`. Older versions never set that field.
export const getHovers = (result: any): readonly Hover[] => {
  const additionalHovers = Array.isArray(result?.additionalHovers) ? result.additionalHovers : []
  return [result, ...additionalHovers].map(toHover).filter(hasContent)
}
