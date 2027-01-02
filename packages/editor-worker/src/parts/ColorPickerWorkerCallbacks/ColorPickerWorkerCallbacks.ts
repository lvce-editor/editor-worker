import * as UpdateColorPickerValue from '../UpdateColorPickerValue/UpdateColorPickerValue.ts'
import * as WrapCommands from '../WrapCommands/WrapCommands.ts'

const updateColorPickerValueCommand = WrapCommands.wrapCommand(UpdateColorPickerValue.updateColorPickerValue, false, false)

export const updateColorPickerValue = async (editorUid: number, value: string): Promise<void> => {
  await updateColorPickerValueCommand(editorUid, value)
}
