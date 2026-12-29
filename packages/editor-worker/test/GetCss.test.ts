import { expect, test } from '@jest/globals'
import { getCss } from '../src/parts/GetCss/GetCss.ts'

test('getCss', () => {
  expect(getCss(42, 20, 24, 8, 40, 20)).toBe(`.Editor[data-uid="42"] {
  --EditorRowContain: size style;
  --EditorRowHeight: 20px;
  --ScrollBarHeight: 24px;
  --ScrollBarTop: 8px;
  --ScrollBarWidth: 40px;
  --ScrollBarLeft: 20px;
}
.EditorBidiRun { display: inline-block; direction: ltr; unicode-bidi: bidi-override; }
.EditorBidiRunRtl { direction: rtl; }
.EditorRow { contain: var(--EditorRowContain, strict); }
.Editor[data-uid="42"] .SelectionTopLeft { border-top-left-radius: 3px; }
.Editor[data-uid="42"] .SelectionTopRight { border-top-right-radius: 3px; }
.Editor[data-uid="42"] .SelectionBottomRight { border-bottom-right-radius: 3px; }
.Editor[data-uid="42"] .SelectionBottomLeft { border-bottom-left-radius: 3px; }
.Editor[data-uid="42"] .EditorLayers {
  height: calc(100% + var(--EditorRowHeight));
  translate: none;
}
.Editor[data-uid="42"] .GutterRows {
  flex: none;
  width: 100%;
  translate: none;
}
.Editor[data-uid="42"] .EditorRows,
.Editor[data-uid="42"] .GutterRows {
  display: flex;
  flex-direction: column;
}
.Editor[data-uid="42"] .EditorCodeLenses,
.Editor[data-uid="42"] .MergeConflictActions,
.Editor[data-uid="42"] .MergeConflictActionsGutter {
  box-sizing: border-box;
  flex: none;
  height: var(--EditorRowHeight);
  line-height: var(--EditorRowHeight);
}
.Editor[data-uid="42"] .EditorCodeLenses {
  align-items: center;
  display: flex;
  user-select: none;
  white-space: pre;
}
.Editor[data-uid="42"] .MergeConflictActions {
  align-items: center;
  display: flex;
  gap: 12px;
  padding-left: 4px;
  user-select: none;
}
.Editor[data-uid="42"] .EditorCodeLens,
.Editor[data-uid="42"] .EditorCodeLensAction,
.Editor[data-uid="42"] .EditorCodeLensSeparator {
  color: var(--EditorCodeLensForeground, #999999);
  font-family: system-ui, sans-serif;
  font-size: 90%;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: pre;
}
.Editor[data-uid="42"] .EditorCodeLensAction {
  appearance: none;
  background: none;
  border: 0;
  cursor: pointer;
  padding: 0;
}
.Editor[data-uid="42"] .EditorCodeLensAction:hover,
.Editor[data-uid="42"] .EditorCodeLensAction:focus-visible {
  color: var(--TextLinkActiveForeground, #4daafc);
  outline: none;
  text-decoration: underline;
}
.Editor[data-uid="42"] .MergeConflictAction {
  appearance: none;
  background: none;
  border: 0;
  color: var(--TextLinkForeground, #3794ff);
  cursor: pointer;
  font: inherit;
  padding: 0;
}
.Editor[data-uid="42"] .MergeConflictAction:hover,
.Editor[data-uid="42"] .MergeConflictAction:focus-visible {
  color: var(--TextLinkActiveForeground, #4daafc);
  outline: none;
  text-decoration: underline;
}
.Editor[data-uid="42"] .EditorProblemsHighlightedRow {
  background: var(--EditorRangeHighlightBackground, rgba(128, 128, 128, 0.18));
  outline: 1px solid var(--EditorRangeHighlightBorder, rgba(128, 128, 128, 0.35));
  outline-offset: -1px;
}
.Editor[data-uid="42"] .EditorLineDecoration {
  color: var(--EditorInlineBlameForeground, rgba(255, 255, 255, 0.5));
  font-style: italic;
  margin-left: 2em;
  user-select: none;
}
.Editor[data-uid="42"] .EditorGutterDecoration {
  bottom: 0;
  left: 0;
  pointer-events: none;
  position: absolute;
  top: 0;
  width: 3px;
}
.Editor[data-uid="42"] .EditorGutterDecorationAdded {
  background: var(--EditorGutterAddedBackground, #2ea043);
}
.Editor[data-uid="42"] .EditorGutterDecorationModified {
  background: var(--EditorGutterModifiedBackground, #0078d4);
}
.Editor[data-uid="42"] .EditorGutterDecorationDeleted {
  background: var(--EditorGutterDeletedBackground, #f85149);
  height: 3px;
  top: calc(50% - 1px);
}
.Editor[data-uid="42"] .EditorGutterDecorationCommand {
  background: transparent;
  border: 0;
  cursor: pointer;
  height: auto;
  left: 0;
  padding: 0;
  pointer-events: auto;
  width: 14px;
}
.Editor[data-uid="42"] .EditorGutterDecorationCommand::before {
  background: var(--EditorGutterCommandForeground, #3fb950);
  content: '';
  display: block;
  height: 100%;
  mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M4 2.5v11l9-5.5z'/%3E%3C/svg%3E") center / 10px 10px no-repeat;
  -webkit-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M4 2.5v11l9-5.5z'/%3E%3C/svg%3E") center / 10px 10px no-repeat;
  width: 100%;
}
.Editor[data-uid="42"] .R{background-color:#add6ff40}
.Editor[data-uid="42"] .EditorTextDecoration {
  position: absolute;
  pointer-events: none;
}
.Editor[data-uid="42"] .BracketMatch {
  position: absolute;
  box-sizing: border-box;
  border: 1px solid var(--EditorBracketMatchBorder, rgba(128, 128, 128, 0.8));
  background: var(--EditorBracketMatchBackground, rgba(128, 128, 128, 0.25));
  pointer-events: none;
}
.Editor[data-uid="42"] .EditorDocumentHighlight {
  position: absolute;
  background: var(--EditorDocumentHighlightBackground, rgba(128, 128, 128, 0.3));
  pointer-events: none;
}
.Editor[data-uid="42"] .EditorDocumentHighlightWrite {
  background: var(--EditorDocumentHighlightWriteBackground, rgba(0, 122, 204, 0.3));
}
.Editor[data-uid="42"] .LinkedEditingRange {
  position: absolute;
  box-sizing: border-box;
  border: 1px solid var(--EditorLinkedEditingBorder, rgba(255, 0, 0, 0.5));
  pointer-events: none;
}
.Editor[data-uid="42"] .ScrollBarThumbVertical {
  height: var(--ScrollBarHeight);
  translate: 0px var(--ScrollBarTop);
}
.Editor[data-uid="42"] .ScrollBarThumbHorizontal {
  width: var(--ScrollBarWidth);
  translate: var(--ScrollBarLeft) 0px;
}
`)
})
