import { RendererWorker } from '@lvce-editor/rpc-registry'
import type { DocumentLink } from '../DocumentLink/DocumentLink.ts'
import { openExternal } from './OpenExternal.ts'

const EXTERNAL_TARGET_PATTERN = /^(?:https?:|mailto:)/i

export const isExternalTarget = (target: string): boolean => EXTERNAL_TARGET_PATTERN.test(target)

export const openDocumentLink = async (link: DocumentLink, platform: number): Promise<void> => {
  if (isExternalTarget(link.target)) {
    await openExternal(link.target, platform)
    return
  }
  await RendererWorker.openUri(link.target, true)
}
