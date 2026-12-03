import { TextMeasurementWorker } from '@lvce-editor/rpc-registry'
import * as FontState from '../FontState/FontState.ts'

export const ensure = async (fontName: string, fontUrl: string) => {
  await TextMeasurementWorker.invoke('TextMeasurement.ensureFont', fontName, fontUrl)
  FontState.setLoaded(fontName)
}
