import type { HoverState } from '../HoverState/HoverState.ts'
import * as GetHoverInfo from '../GetHoverInfo/GetHoverInfo.ts'

export const loadHoverContent = async (state: HoverState, position?: any): Promise<HoverState | undefined> => {
  const hoverInfo = await GetHoverInfo.getEditorHoverInfo(state.editorUid, position)
  if (!hoverInfo) {
    return undefined
  }
  const { additionalSections, documentation, documentationVirtualDom, height, lineInfos, matchingDiagnostics, width, x, y } = hoverInfo
  return {
    // eslint-disable-next-line virtual-dom/no-stale-state-after-await -- returns the next state derived from its input; the per-editor command queue serializes updates and the caller commits the result
    ...state,
    additionalSections,
    diagnostics: matchingDiagnostics,
    documentation,
    documentationVirtualDom,
    height,
    lineInfos,
    width,
    x,
    y,
  }
}
