import { RendererWorker } from '@lvce-editor/rpc-registry'

export const findAllReferences = async (editor: any) => {
  await RendererWorker.showSideBar('References', /* focus */ true)
  return editor
}
