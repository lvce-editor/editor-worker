import type { HoverState } from '../HoverState/HoverState.ts'
import * as GetHoverVirtualDom from '../GetHoverVirtualDom/GetHoverVirtualDom.ts'
import * as RenderMethod from '../RenderMethod/RenderMethod.ts'

const renderHoverDom = {
  apply(oldState: HoverState, newState: HoverState) {
    const dom = GetHoverVirtualDom.getHoverVirtualDom(
      newState.lineInfos,
      newState.documentationVirtualDom,
      newState.diagnostics,
      newState.editorUid,
      newState.additionalSections,
    )
    return [/* method */ RenderMethod.SetDom2, dom]
  },
  isEqual: (oldState: HoverState, newState: HoverState) =>
    oldState.lineInfos === newState.lineInfos &&
    oldState.documentationVirtualDom === newState.documentationVirtualDom &&
    oldState.additionalSections === newState.additionalSections &&
    oldState.diagnostics === newState.diagnostics &&
    oldState.editorUid === newState.editorUid,
}

const renderBounds = {
  apply(oldState: HoverState, newState: HoverState) {
    const { height, width, x, y } = newState
    return [RenderMethod.SetBounds, x, y, width, height]
  },
  isEqual: (oldState: HoverState, newState: HoverState) => oldState.x === newState.x && oldState.y === newState.y,
}

const render = [renderHoverDom, renderBounds]

export const renderHover = (oldState: HoverState, newState: HoverState) => {
  const commands = []
  for (const item of render) {
    if (!item.isEqual(oldState, newState)) {
      commands.push(item.apply(oldState, newState))
    }
  }
  return commands
}
