import type { HoverSection } from '../HoverSection/HoverSection.ts'
import type { VirtualDomNode } from '../VirtualDomNode/VirtualDomNode.ts'
import * as ClassNames from '../ClassNames/ClassNames.ts'
import * as DomEventListenerFunctions from '../DomEventListenerFunctions/DomEventListenerFunctions.ts'
import * as GetDiagnosticHoverDetail from '../GetDiagnosticHoverDetail/GetDiagnosticHoverDetail.ts'
import * as GetLineInfosVirtualDom from '../GetLineInfosVirtualDom/GetLineInfosVirtualDom.ts'
import * as MergeClassNames from '../MergeClassNames/MergeClassNames.ts'
import * as TabIndex from '../TabIndex/TabIndex.ts'
import * as VirtualDomElements from '../VirtualDomElements/VirtualDomElements.ts'
import { text } from '../VirtualDomHelpers/VirtualDomHelpers.ts'

const hoverProblemMessage: VirtualDomNode = {
  childCount: 1,
  className: ClassNames.HoverProblemMessage,
  type: VirtualDomElements.Span,
}

const hoverProblemDetail: VirtualDomNode = {
  childCount: 1,
  className: ClassNames.HoverProblemDetail,
  type: VirtualDomElements.Span,
}

const hoverProblemLineBreak: VirtualDomNode = {
  childCount: 0,
  type: VirtualDomElements.Br,
}

const hoverDocumentationNode: VirtualDomNode = {
  childCount: 1,
  className: ClassNames.HoverDocumentation,
  type: VirtualDomElements.Div,
}

const separatedHoverDocumentationNode: VirtualDomNode = {
  childCount: 1,
  className: ClassNames.HoverDocumentationSeparated,
  type: VirtualDomElements.Div,
}

const hoverSashNode: VirtualDomNode = {
  childCount: 0,
  className: MergeClassNames.mergeClassNames('Sash', 'SashVertical', 'SashResize'),
  type: VirtualDomElements.Div,
}

const getSectionChildCount = ({ documentationVirtualDom, lineInfos }: HoverSection): number => {
  return (lineInfos.length > 0 ? 1 : 0) + (documentationVirtualDom.length > 0 ? 1 : 0)
}

const getSectionVirtualDom = (section: HoverSection, index: number): readonly VirtualDomNode[] => {
  const { documentationVirtualDom, lineInfos } = section
  const dom: VirtualDomNode[] = []
  if (lineInfos.length > 0) {
    dom.push(
      {
        childCount: lineInfos.length,
        className: ClassNames.HoverDisplayString,
        type: VirtualDomElements.Div,
      },
      ...GetLineInfosVirtualDom.getLineInfosVirtualDom(lineInfos),
    )
  }
  if (documentationVirtualDom.length > 0) {
    const isSeparated = index > 0 && lineInfos.length === 0
    dom.push(isSeparated ? separatedHoverDocumentationNode : hoverDocumentationNode, ...documentationVirtualDom)
  }
  return dom
}

const getEditorHoverClassName = (lineInfos: any, documentationVirtualDom: readonly VirtualDomNode[], diagnostics: any): string => {
  const isDiagnosticOnly = diagnostics?.length === 1 && lineInfos.length === 0 && documentationVirtualDom.length === 0
  return MergeClassNames.mergeClassNames('Viewlet', 'EditorHover', isDiagnosticOnly ? ClassNames.EditorHoverDiagnosticOnly : '')
}

export const getHoverVirtualDom = (
  lineInfos: any,
  documentationVirtualDom: readonly VirtualDomNode[],
  diagnostics: any,
  editorUid = 0,
  additionalSections: readonly HoverSection[] = [],
): readonly VirtualDomNode[] => {
  const sections: readonly HoverSection[] = [{ documentationVirtualDom, lineInfos }, ...additionalSections]
  const diagnosticsCount = diagnostics && diagnostics.length > 0 ? 1 : 0
  const sectionsCount = sections.reduce((total, section) => total + getSectionChildCount(section), 0)
  const dom: VirtualDomNode[] = []
  dom.push({
    childCount: diagnosticsCount + sectionsCount + 1,
    className: getEditorHoverClassName(lineInfos, documentationVirtualDom, diagnostics),
    'data-uid': editorUid,
    onMouseDown: DomEventListenerFunctions.HandleHoverMouseDown,
    onMouseOut: DomEventListenerFunctions.HandleMouseOut,
    onMouseOver: DomEventListenerFunctions.HandleMouseOver,
    tabIndex: TabIndex.Focusable,
    type: VirtualDomElements.Div,
  })
  if (diagnostics && diagnostics.length > 0) {
    dom.push({
      childCount: diagnostics.length * 2 + diagnostics.length - 1,
      className: ClassNames.HoverProblem,
      type: VirtualDomElements.Div,
    })
    for (const [index, diagnostic] of diagnostics.entries()) {
      if (index > 0) {
        dom.push(hoverProblemLineBreak)
      }
      dom.push(hoverProblemMessage, text(diagnostic.message), hoverProblemDetail, text(GetDiagnosticHoverDetail.getDiagnosticHoverDetail(diagnostic)))
    }
  }

  dom.push(...sections.flatMap(getSectionVirtualDom))
  dom.push(hoverSashNode)

  return dom
}
