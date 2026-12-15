import * as GetTokenAtPosition from '../GetTokenAtPosition/GetTokenAtPosition.ts'
import * as GetTokensViewport2 from '../GetTokensViewport2/GetTokensViewport2.ts'
import { isDefaultPlainText } from '../IsDefaultPlainText/IsDefaultPlainText.ts'
import * as TokenizePlainText from '../TokenizePlainText/TokenizePlainText.ts'
import * as TokenMaps from '../TokenMaps/TokenMaps.ts'
import * as EditorShowMessage from './EditorCommandShowMessage.ts'

const noTokenMessage = 'No token at cursor'

// Same rules as the minimap: an embedded result that covers the whole line replaces the line's own tokens.
const getLineTokens = (lineState: any, embeddedResults: readonly any[], tokenMap: any, lineLength: number) => {
  const embeddedResult = embeddedResults[lineState?.embeddedResultIndex]
  if (embeddedResult?.isFull) {
    return {
      tokenMap: embeddedResult.TokenMap,
      tokens: embeddedResult.result.tokens || [0, lineLength],
    }
  }
  return {
    tokenMap,
    tokens: lineState?.tokens || [0, lineLength],
  }
}

const getInspectMessage = async (editor: any, rowIndex: number, columnIndex: number): Promise<string> => {
  const { languageId, lines } = editor
  const line: string = lines[rowIndex] ?? ''
  if (line.length === 0) {
    return noTokenMessage
  }
  const result = await GetTokensViewport2.getTokensViewport2(editor, rowIndex, rowIndex + 1, false)
  const defaultTokenMap = isDefaultPlainText(editor) ? TokenizePlainText.TokenMap : TokenMaps.get(languageId)
  const { tokenMap, tokens } = getLineTokens(result.tokens[0], result.embeddedResults, defaultTokenMap, line.length)
  const token = GetTokenAtPosition.getTokenAtPosition(line, tokens, columnIndex, tokenMap)
  if (!token) {
    return noTokenMessage
  }
  return `${token.typeName}: "${token.text}" (columns ${token.startColumn}-${token.endColumn}, ${languageId})`
}

export const inspectTokens = async (editor: any) => {
  const { primarySelectionIndex = 0, selections } = editor
  const rowIndex = selections[primarySelectionIndex + 2]
  const columnIndex = selections[primarySelectionIndex + 3]
  const message = await getInspectMessage(editor, rowIndex, columnIndex)
  return EditorShowMessage.editorShowMessage(editor, rowIndex, columnIndex, message, false)
}
