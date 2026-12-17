import type { RenameState } from '../RenameState/RenameState.ts'

export const renderFull = (oldState: RenameState, newState: RenameState) => {
  const commands = [...newState.commands]
  // @ts-ignore
  newState.commands = [] // eslint-disable-line virtual-dom/no-state-mutation -- rendering drains the queued commands so each is sent once
  return commands
}
