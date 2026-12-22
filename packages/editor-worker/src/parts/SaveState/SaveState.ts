import type { EditorState } from '../State/State.ts'
import * as GetWidgetHotReloadDescriptor from '../GetWidgetHotReloadDescriptor/GetWidgetHotReloadDescriptor.ts'
import * as IsPersistentWidget from '../IsPersistentWidget/IsPersistentWidget.ts'

export const saveState = async (state: EditorState, hotReload: unknown): Promise<any> => {
  const { deltaY, endOfLine, explicitLanguageId, largeFile, lines, modified, redoStack, selections, undoStack, widgets: stateWidgets = [] } = state
  const persistentWidgets = []
  for (const widget of stateWidgets) {
    if (!widget?.newState || !IsPersistentWidget.isPersistentWidget(widget.id)) {
      continue
    }
    const descriptor = GetWidgetHotReloadDescriptor.getWidgetHotReloadDescriptor(widget.id)
    if (!descriptor) {
      continue
    }
    persistentWidgets.push({ descriptor, widget })
  }
  const widgets = await Promise.all(
    persistentWidgets.map(async ({ descriptor, widget }) => {
      const widgetState = await descriptor.invoke(`${descriptor.name}.saveState`, widget.newState.uid)
      return { id: widget.id, state: widgetState }
    }),
  )
  const savedState = {
    ...(explicitLanguageId && { explicitLanguageId }),
    ...(largeFile && { largeFile: true }),
    deltaY,
    ...(widgets.length > 0 && { widgets }),
    ...((redoStack.length > 0 || undoStack.length > 0) && { lines, redoStack, undoStack }),
  }
  if (hotReload !== true) {
    return savedState
  }
  return {
    ...savedState,
    deltaY,
    endOfLine,
    hotReload: true,
    lines,
    modified,
    redoStack,
    selections: [...selections],
    undoStack,
  }
}
