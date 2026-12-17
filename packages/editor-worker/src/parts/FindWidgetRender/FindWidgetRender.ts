import type { FindWidgetState } from '../FindWidgetState/FindWidgetState.ts'

export const renderFull = (oldState: FindWidgetState, newState: FindWidgetState) => {
  const commands = [...newState.commands]
  // @ts-ignore
  newState.commands = [] // eslint-disable-line virtual-dom/no-state-mutation -- rendering drains the queued commands so each is sent once
  return commands
}
