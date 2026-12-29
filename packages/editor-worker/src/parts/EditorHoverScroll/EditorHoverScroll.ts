import { WidgetId } from '@lvce-editor/constants'
import * as EditorHoverDismissalState from '../EditorHoverDismissalState/EditorHoverDismissalState.ts'
import * as EditorHoverState from '../EditorHoverState/EditorHoverState.ts'
import * as RemoveEditorWidget from '../RemoveEditorWidget/RemoveEditorWidget.ts'
import * as WidgetRevision from '../WidgetRevision/WidgetRevision.ts'

const hasHoverWidget = (editor: any): boolean => {
  return editor.widgets?.some((widget: any) => widget.id === WidgetId.Hover) ?? false
}

// Scrolling moves the text under a visible or still-pending hover, so both are dropped.
// Only the hover widget is removed: focus is left where it is, because the scroll may come
// from a focused find input or another widget. Scrolls that do not move the viewport are
// ignored, so a hover is kept when the wheel hits the top or bottom edge.
export const dismissHoverOnScroll = (before: any, after: any): any => {
  if (before.deltaX === after.deltaX && before.deltaY === after.deltaY) {
    return after
  }
  EditorHoverState.clear(after.uid)
  EditorHoverDismissalState.clear(after.uid)
  if (!hasHoverWidget(after)) {
    return after
  }
  return {
    ...after,
    widgetRevision: WidgetRevision.next(after.uid),
    widgets: RemoveEditorWidget.removeEditorWidget(after.widgets, WidgetId.Hover),
  }
}
