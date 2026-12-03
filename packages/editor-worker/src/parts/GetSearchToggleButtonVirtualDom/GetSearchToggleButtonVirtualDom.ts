import type { VirtualDomNode } from '../VirtualDomNode/VirtualDomNode.ts'
import * as EditorStrings from '../EditorStrings/EditorStrings.ts'
import * as InputName from '../InputName/InputName.ts'
import * as MergeClassNames from '../MergeClassNames/MergeClassNames.ts'
import * as VirtualDomElements from '../VirtualDomElements/VirtualDomElements.ts'

export const getSearchToggleButtonVirtualDom = (replaceExpanded: boolean, onClick = ''): readonly VirtualDomNode[] => {
  return [
    {
      ariaExpanded: replaceExpanded,
      ariaLabel: EditorStrings.toggleReplace(),
      childCount: 1,
      className: MergeClassNames.mergeClassNames('IconButton', 'SearchToggleButton', replaceExpanded ? 'SearchToggleButtonExpanded' : ''),
      'data-command': 'toggleReplace',
      name: InputName.ToggleReplace,
      onClick,
      onFocus: 'handleToggleReplaceFocus',
      title: EditorStrings.toggleReplace(),
      type: VirtualDomElements.Button,
    },
    {
      childCount: 0,
      className: MergeClassNames.mergeClassNames('MaskIcon', replaceExpanded ? 'MaskIconChevronDown' : 'MaskIconChevronRight'),
      type: VirtualDomElements.Div,
    },
  ]
}
