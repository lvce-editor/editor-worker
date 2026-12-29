import * as EditorViewport from '../EditorViewport/EditorViewport.ts'

export const getCss = (
  uid: number,
  rowHeight: number,
  scrollBarHeight: number,
  scrollBarTop: number,
  scrollBarWidth: number,
  scrollBarLeft: number,
  deltaY = 0,
): string => {
  const editorSelector = `.Editor[data-uid="${uid}"]`
  const scrollOffset = EditorViewport.getScrollOffset(deltaY, rowHeight)
  const translate = scrollOffset === 0 ? 'none' : `0px -${scrollOffset}px`
  return `${editorSelector} {
  --EditorRowContain: size style;
  --EditorRowHeight: ${rowHeight}px;
  --ScrollBarHeight: ${scrollBarHeight}px;
  --ScrollBarTop: ${scrollBarTop}px;
  --ScrollBarWidth: ${scrollBarWidth}px;
  --ScrollBarLeft: ${scrollBarLeft}px;
}
.EditorBidiRun { display: inline-block; direction: ltr; unicode-bidi: bidi-override; }
.EditorBidiRunRtl { direction: rtl; }
.EditorRow { contain: var(--EditorRowContain, strict); }
${editorSelector} .SelectionTopLeft { border-top-left-radius: 3px; }
${editorSelector} .SelectionTopRight { border-top-right-radius: 3px; }
${editorSelector} .SelectionBottomRight { border-bottom-right-radius: 3px; }
${editorSelector} .SelectionBottomLeft { border-bottom-left-radius: 3px; }
${editorSelector} .EditorLayers {
  height: calc(100% + var(--EditorRowHeight));
  translate: ${translate};
}
${editorSelector} .GutterRows {
  flex: none;
  width: 100%;
  translate: ${translate};
}
${editorSelector} .EditorRows,
${editorSelector} .GutterRows {
  display: flex;
  flex-direction: column;
}
${editorSelector} .EditorCodeLenses,
${editorSelector} .MergeConflictActions,
${editorSelector} .MergeConflictActionsGutter {
  box-sizing: border-box;
  flex: none;
  height: var(--EditorRowHeight);
  line-height: var(--EditorRowHeight);
}
${editorSelector} .EditorCodeLenses {
  align-items: center;
  display: flex;
  user-select: none;
  white-space: pre;
}
${editorSelector} .MergeConflictActions {
  align-items: center;
  display: flex;
  gap: 12px;
  padding-left: 4px;
  user-select: none;
}
${editorSelector} .EditorCodeLens,
${editorSelector} .EditorCodeLensAction,
${editorSelector} .EditorCodeLensSeparator {
  color: var(--EditorCodeLensForeground, #999999);
  font-family: system-ui, sans-serif;
  font-size: 90%;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: pre;
}
${editorSelector} .EditorCodeLensAction {
  appearance: none;
  background: none;
  border: 0;
  cursor: pointer;
  padding: 0;
}
${editorSelector} .EditorCodeLensAction:hover,
${editorSelector} .EditorCodeLensAction:focus-visible {
  color: var(--TextLinkActiveForeground, #4daafc);
  outline: none;
  text-decoration: underline;
}
${editorSelector} .MergeConflictAction {
  appearance: none;
  background: none;
  border: 0;
  color: var(--TextLinkForeground, #3794ff);
  cursor: pointer;
  font: inherit;
  padding: 0;
}
${editorSelector} .MergeConflictAction:hover,
${editorSelector} .MergeConflictAction:focus-visible {
  color: var(--TextLinkActiveForeground, #4daafc);
  outline: none;
  text-decoration: underline;
}
${editorSelector} .EditorProblemsHighlightedRow {
  background: var(--EditorRangeHighlightBackground, rgba(128, 128, 128, 0.18));
  outline: 1px solid var(--EditorRangeHighlightBorder, rgba(128, 128, 128, 0.35));
  outline-offset: -1px;
}
${editorSelector} .EditorLineDecoration {
  color: var(--EditorInlineBlameForeground, rgba(255, 255, 255, 0.5));
  font-style: italic;
  margin-left: 2em;
  user-select: none;
}
${editorSelector} .EditorGutterDecoration {
  bottom: 0;
  left: 0;
  pointer-events: none;
  position: absolute;
  top: 0;
  width: 3px;
}
${editorSelector} .EditorGutterDecorationAdded {
  background: var(--EditorGutterAddedBackground, #2ea043);
}
${editorSelector} .EditorGutterDecorationModified {
  background: var(--EditorGutterModifiedBackground, #0078d4);
}
${editorSelector} .EditorGutterDecorationDeleted {
  background: var(--EditorGutterDeletedBackground, #f85149);
  height: 3px;
  top: calc(50% - 1px);
}
${editorSelector} .EditorGutterDecorationCommand {
  background: transparent;
  border: 0;
  cursor: pointer;
  height: auto;
  left: 0;
  padding: 0;
  pointer-events: auto;
  width: 14px;
}
${editorSelector} .EditorGutterDecorationCommand::before {
  background: var(--EditorGutterCommandForeground, #3fb950);
  content: '';
  display: block;
  height: 100%;
  mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M4 2.5v11l9-5.5z'/%3E%3C/svg%3E") center / 10px 10px no-repeat;
  -webkit-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M4 2.5v11l9-5.5z'/%3E%3C/svg%3E") center / 10px 10px no-repeat;
  width: 100%;
}
${editorSelector} .R{background-color:#add6ff40}
${editorSelector} .EditorTextDecoration {
  position: absolute;
  pointer-events: none;
}
${editorSelector} .BracketMatch {
  position: absolute;
  box-sizing: border-box;
  border: 1px solid var(--EditorBracketMatchBorder, rgba(128, 128, 128, 0.8));
  background: var(--EditorBracketMatchBackground, rgba(128, 128, 128, 0.25));
  pointer-events: none;
}
${editorSelector} .EditorDocumentHighlight {
  position: absolute;
  background: var(--EditorDocumentHighlightBackground, rgba(128, 128, 128, 0.3));
  pointer-events: none;
}
${editorSelector} .EditorDocumentHighlightWrite {
  background: var(--EditorDocumentHighlightWriteBackground, rgba(0, 122, 204, 0.3));
}
${editorSelector} .LinkedEditingRange {
  position: absolute;
  box-sizing: border-box;
  border: 1px solid var(--EditorLinkedEditingBorder, rgba(255, 0, 0, 0.5));
  pointer-events: none;
}
${editorSelector} .ScrollBarThumbVertical {
  height: var(--ScrollBarHeight);
  translate: 0px var(--ScrollBarTop);
}
${editorSelector} .ScrollBarThumbHorizontal {
  width: var(--ScrollBarWidth);
  translate: var(--ScrollBarLeft) 0px;
}
`
}
