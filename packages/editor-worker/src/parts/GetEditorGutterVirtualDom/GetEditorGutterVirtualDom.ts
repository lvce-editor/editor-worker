import type { EditorGutterDecoration } from '../EditorGutterDecoration/EditorGutterDecoration.ts'
import * as AriaRoles from '../AriaRoles/AriaRoles.ts'
import * as DomEventListenerFunctions from '../DomEventListenerFunctions/DomEventListenerFunctions.ts'
import * as EditorStrings from '../EditorStrings/EditorStrings.ts'
import * as MergeClassNames from '../MergeClassNames/MergeClassNames.ts'
import * as VirtualDomElements from '../VirtualDomElements/VirtualDomElements.ts'
import { text } from '../VirtualDomHelpers/VirtualDomHelpers.ts'

const commandDecorationClassName = MergeClassNames.mergeClassNames('EditorGutterDecoration', 'EditorGutterDecorationCommand')

/**
Returns the position of the command decoration at index among the command decorations of its row.
*/
const getCommandIndex = (gutterDecorations: readonly EditorGutterDecoration[], index: number): number => {
  const { rowIndex } = gutterDecorations[index]
  let commandIndex = 0
  for (let i = 0; i < index; i++) {
    if (gutterDecorations[i].type === 'command' && gutterDecorations[i].rowIndex === rowIndex) {
      commandIndex++
    }
  }
  return commandIndex
}

const getGutterInfoVirtualDom = (gutterInfo: any, activeLineNumber: number) => {
  const isBreakpoint = typeof gutterInfo === 'object' && gutterInfo.isBreakpoint
  const isLightBulb = typeof gutterInfo === 'object' && gutterInfo.isLightBulb
  const isMergeConflictActions = typeof gutterInfo === 'object' && gutterInfo.isMergeConflictActions
  const lineNumber = typeof gutterInfo === 'object' ? gutterInfo.lineNumber : gutterInfo
  const gutterDecorations: readonly EditorGutterDecoration[] = typeof gutterInfo === 'object' ? gutterInfo.gutterDecorations || [] : []
  const showLineNumber = typeof gutterInfo !== 'object' || gutterInfo.showLineNumber !== false
  const label = isLightBulb ? `Show Code Actions on line ${lineNumber}` : `Breakpoint on line ${lineNumber}`
  let className = lineNumber === activeLineNumber ? 'LineNumber LineNumberActive' : 'LineNumber'
  if (isMergeConflictActions) {
    className += ' MergeConflictActionsGutter'
  } else if (isLightBulb) {
    className += ' LineNumberLightBulb MaskIconLightBulb'
  } else if (isBreakpoint) {
    className += ' LineNumberBreakpoint'
  }
  return [
    {
      ...((isBreakpoint || isLightBulb) && { 'aria-label': label, title: label }),
      ...(isBreakpoint && !isLightBulb && { style: 'color:var(--DebugIconBreakpointForeground,#e51400)' }),
      childCount: gutterDecorations.length + 1,
      className,
      ...(isLightBulb && { onClick: DomEventListenerFunctions.HandleLightBulbClick, role: AriaRoles.Button }),
      type: VirtualDomElements.Span,
    },
    ...gutterDecorations.map((decoration, index) => {
      if (decoration.type === 'command') {
        return {
          'aria-label': decoration.label,
          childCount: 0,
          className: commandDecorationClassName,
          'data-command-index': String(getCommandIndex(gutterDecorations, index)),
          'data-row-index': String(decoration.rowIndex),
          onClick: DomEventListenerFunctions.HandleGutterCommandClick,
          onPointerDown: DomEventListenerFunctions.HandleGutterCommandPointerDown,
          title: decoration.label,
          type: VirtualDomElements.Button,
        }
      }
      return {
        ariaLabel: EditorStrings.gutterDecorationOnLine(decoration.type[0].toUpperCase() + decoration.type.slice(1), lineNumber),
        childCount: 0,
        className: MergeClassNames.mergeClassNames(
          'EditorGutterDecoration',
          `EditorGutterDecoration${decoration.type[0].toUpperCase()}${decoration.type.slice(1)}`,
        ),
        title: EditorStrings.gutterDecorationOnLine(decoration.type[0].toUpperCase() + decoration.type.slice(1), lineNumber),
        type: VirtualDomElements.Span,
      }
    }),
    text(isMergeConflictActions || isLightBulb ? '' : isBreakpoint ? '●' : showLineNumber ? lineNumber : ''),
  ]
}

export const getEditorGutterVirtualDom = (gutterInfos: readonly any[], activeLineNumber = -1) => {
  const dom = gutterInfos.flatMap((gutterInfo) => getGutterInfoVirtualDom(gutterInfo, activeLineNumber))
  if (gutterInfos.length === 0) {
    return []
  }
  return [
    {
      childCount: gutterInfos.length,
      className: 'GutterRows',
      type: VirtualDomElements.Div,
    },
    ...dom,
  ]
}
