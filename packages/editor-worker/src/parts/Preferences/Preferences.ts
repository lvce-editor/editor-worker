import { RendererWorker } from '@lvce-editor/rpc-registry'
import * as ApplicationRpc from '../ApplicationRpc/ApplicationRpc.ts'

export const get = async (key: string, applicationId?: string): Promise<any> => {
  const value =
    applicationId === undefined ? await RendererWorker.getPreference(key) : await ApplicationRpc.invoke(applicationId, 'Preferences.get', key)
  return value
}

// One request for several keys. The values are in the same order as the keys.
export const getMany = async (keys: readonly string[], applicationId?: string): Promise<readonly any[]> => {
  const values: readonly any[] =
    applicationId === undefined
      ? await RendererWorker.invoke('Preferences.getMany', keys)
      : await ApplicationRpc.invoke(applicationId, 'Preferences.getMany', keys)
  return values
}

export const update = async (settings: Record<string, unknown>): Promise<void> => {
  await RendererWorker.invoke('Preferences.update', settings)
}
