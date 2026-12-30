interface WidgetStateWithCommands {
  readonly commands?: readonly any[]
}

// Widget workers return each change only once, so commands of an earlier widget command
// that have not been rendered yet must be kept. They are moved instead of copied, because
// a render can happen before the returned state is committed and would send them twice.
export const queueWidgetCommands = <T extends WidgetStateWithCommands>(state: T, commands: readonly any[]): T => {
  const { commands: pendingCommands = [] } = state
  if (pendingCommands.length === 0) {
    return {
      ...state,
      commands,
    }
  }
  // @ts-ignore
  state.commands = [] // eslint-disable-line virtual-dom/no-state-mutation -- the pending commands now belong to the returned state
  return {
    ...state,
    commands: [...pendingCommands, ...commands],
  }
}
