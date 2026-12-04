import * as EditorGoToDefinition from '../EditorCommand/EditorCommandGoToDefinition.ts'
import * as LinkDetection from '../LinkDetection/LinkDetection.ts'
import * as TextDocument from '../TextDocument/TextDocument.ts'
import { openDocumentLink } from './OpenDocumentLink.ts'
import { openExternal } from './OpenExternal.ts'

// TODO first change cursor position, then run go to definition
// cursor should appear at mousedown position immediately
export const handleSingleClickWithAlt = async (editor: any, position: any) => {
  const { platform } = editor
  const { columnIndex, rowIndex } = position

  // Check if the click is on a link
  const offset = TextDocument.offsetAt(editor, rowIndex, columnIndex)
  const documentLink = LinkDetection.getDocumentLinkAtOffset(editor, offset)
  if (documentLink) {
    await openDocumentLink(documentLink, platform)
    return editor
  }
  const url = LinkDetection.getUrlAtOffset(editor, offset)

  if (url) {
    // Open the link
    await openExternal(url, platform)
    return editor
  }

  // Otherwise, perform the default go to definition
  const newEditor = { ...editor, selections: new Uint32Array([rowIndex, columnIndex, rowIndex, columnIndex]) }
  const newEditor2 = await EditorGoToDefinition.goToDefinition(newEditor)
  return newEditor2
}
