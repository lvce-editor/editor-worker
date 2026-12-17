import type { ColorPickerState } from '../ColorPickerState/ColorPickerState.ts'

export const renderFull = (oldState: ColorPickerState, newState: ColorPickerState) => {
  const commands = [...newState.commands]
  // @ts-ignore
  newState.commands = [] // eslint-disable-line virtual-dom/no-state-mutation -- rendering drains the queued commands so each is sent once
  return commands
}
