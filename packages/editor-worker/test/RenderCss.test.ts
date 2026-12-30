import { expect, test } from '@jest/globals'
import { ViewletCommand } from '@lvce-editor/constants'
import { renderCss } from '../src/parts/RenderCss/RenderCss.ts'

test('renderCss', () => {
  const newState = {
    deltaX: 40,
    deltaY: 40,
    finalDeltaY: 80,
    height: 40,
    longestLineWidth: 160,
    minimumSliderSize: 24,
    rowHeight: 20,
    scrollBarHeight: 24,
    uid: 1,
    width: 80,
  }

  expect(renderCss({} as any, newState as any)).toStrictEqual([
    ViewletCommand.SetCss,
    1,
    `.Editor[data-uid="1"] {
  --EditorRowContain: size style;
  --EditorRowHeight: 20px;
  --ScrollBarHeight: 24px;
  --ScrollBarTop: 8px;
  --ScrollBarWidth: 0px;
  --ScrollBarLeft: 0px;
}
.EditorBidiRun { display: inline-block; direction: ltr; unicode-bidi: bidi-override; }
.EditorBidiRunRtl { direction: rtl; }
.EditorRow { contain: var(--EditorRowContain, strict); }
.Editor[data-uid="1"] .SelectionTopLeft { border-top-left-radius: 3px; }
.Editor[data-uid="1"] .SelectionTopRight { border-top-right-radius: 3px; }
.Editor[data-uid="1"] .SelectionBottomRight { border-bottom-right-radius: 3px; }
.Editor[data-uid="1"] .SelectionBottomLeft { border-bottom-left-radius: 3px; }
.Editor[data-uid="1"] .EditorLayers {
  height: calc(100% + var(--EditorRowHeight));
  translate: none;
}
.Editor[data-uid="1"] .GutterRows {
  flex: none;
  width: 100%;
  translate: none;
}
.Editor[data-uid="1"] .EditorRows,
.Editor[data-uid="1"] .GutterRows {
  display: flex;
  flex-direction: column;
}
.Editor[data-uid="1"] .EditorCodeLenses,
.Editor[data-uid="1"] .MergeConflictActions,
.Editor[data-uid="1"] .MergeConflictActionsGutter {
  box-sizing: border-box;
  flex: none;
  height: var(--EditorRowHeight);
  line-height: var(--EditorRowHeight);
}
.Editor[data-uid="1"] .EditorCodeLenses {
  align-items: center;
  display: flex;
  user-select: none;
  white-space: pre;
}
.Editor[data-uid="1"] .MergeConflictActions {
  align-items: center;
  display: flex;
  gap: 12px;
  padding-left: 4px;
  user-select: none;
}
.Editor[data-uid="1"] .EditorCodeLens,
.Editor[data-uid="1"] .EditorCodeLensAction,
.Editor[data-uid="1"] .EditorCodeLensSeparator {
  color: var(--EditorCodeLensForeground, #999999);
  font-family: system-ui, sans-serif;
  font-size: 90%;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: pre;
}
.Editor[data-uid="1"] .EditorCodeLensAction {
  appearance: none;
  background: none;
  border: 0;
  cursor: pointer;
  padding: 0;
}
.Editor[data-uid="1"] .EditorCodeLensAction:hover,
.Editor[data-uid="1"] .EditorCodeLensAction:focus-visible {
  color: var(--TextLinkActiveForeground, #4daafc);
  outline: none;
  text-decoration: underline;
}
.Editor[data-uid="1"] .MergeConflictAction {
  appearance: none;
  background: none;
  border: 0;
  color: var(--TextLinkForeground, #3794ff);
  cursor: pointer;
  font: inherit;
  padding: 0;
}
.Editor[data-uid="1"] .MergeConflictAction:hover,
.Editor[data-uid="1"] .MergeConflictAction:focus-visible {
  color: var(--TextLinkActiveForeground, #4daafc);
  outline: none;
  text-decoration: underline;
}
.Editor[data-uid="1"] .EditorProblemsHighlightedRow {
  background: var(--EditorRangeHighlightBackground, rgba(128, 128, 128, 0.18));
  outline: 1px solid var(--EditorRangeHighlightBorder, rgba(128, 128, 128, 0.35));
  outline-offset: -1px;
}
.Editor[data-uid="1"] .EditorLineDecoration {
  color: var(--EditorInlineBlameForeground, rgba(255, 255, 255, 0.5));
  font-style: italic;
  margin-left: 2em;
  user-select: none;
}
.Editor[data-uid="1"] .EditorGutterDecoration {
  bottom: 0;
  left: 0;
  pointer-events: none;
  position: absolute;
  top: 0;
  width: 3px;
}
.Editor[data-uid="1"] .EditorGutterDecorationAdded {
  background: var(--EditorGutterAddedBackground, #2ea043);
}
.Editor[data-uid="1"] .EditorGutterDecorationModified {
  background: var(--EditorGutterModifiedBackground, #0078d4);
}
.Editor[data-uid="1"] .EditorGutterDecorationDeleted {
  background: var(--EditorGutterDeletedBackground, #f85149);
  height: 3px;
  top: calc(50% - 1px);
}
.Editor[data-uid="1"] .EditorGutterDecorationCommand {
  background: transparent;
  border: 0;
  cursor: pointer;
  height: auto;
  left: 0;
  padding: 0;
  pointer-events: auto;
  width: 14px;
}
.Editor[data-uid="1"] .EditorGutterDecorationCommand::before {
  background: var(--EditorGutterCommandForeground, #3fb950);
  content: '';
  display: block;
  height: 100%;
  mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M4 2.5v11l9-5.5z'/%3E%3C/svg%3E") center / 10px 10px no-repeat;
  -webkit-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M4 2.5v11l9-5.5z'/%3E%3C/svg%3E") center / 10px 10px no-repeat;
  width: 100%;
}
.Editor[data-uid="1"] .R{background-color:#add6ff40}
.Editor[data-uid="1"] .EditorTextDecoration {
  position: absolute;
  pointer-events: none;
}
.Editor[data-uid="1"] .BracketMatch {
  position: absolute;
  box-sizing: border-box;
  border: 1px solid var(--EditorBracketMatchBorder, rgba(128, 128, 128, 0.8));
  background: var(--EditorBracketMatchBackground, rgba(128, 128, 128, 0.25));
  pointer-events: none;
}
.Editor[data-uid="1"] .EditorDocumentHighlight {
  position: absolute;
  background: var(--EditorDocumentHighlightBackground, rgba(128, 128, 128, 0.3));
  pointer-events: none;
}
.Editor[data-uid="1"] .EditorDocumentHighlightWrite {
  background: var(--EditorDocumentHighlightWriteBackground, rgba(0, 122, 204, 0.3));
}
.Editor[data-uid="1"] .LinkedEditingRange {
  position: absolute;
  box-sizing: border-box;
  border: 1px solid var(--EditorLinkedEditingBorder, rgba(255, 0, 0, 0.5));
  pointer-events: none;
}
.Editor[data-uid="1"] .ScrollBarThumbVertical {
  height: var(--ScrollBarHeight);
  translate: 0px var(--ScrollBarTop);
}
.Editor[data-uid="1"] .ScrollBarThumbHorizontal {
  width: var(--ScrollBarWidth);
  translate: var(--ScrollBarLeft) 0px;
}
`,
  ])
})

test('horizontal thumb geometry does not rewrite the editor stylesheet', () => {
  const state = {
    deltaX: 0,
    deltaY: 0,
    finalDeltaY: 0,
    gutterWidth: 0,
    height: 400,
    longestLineWidth: 500,
    minimumSliderSize: 24,
    rowHeight: 20,
    scrollBarHeight: 0,
    uid: 1,
    width: 200,
  }
  const next = { ...state, deltaX: 10, longestLineWidth: 600 }
  expect(renderCss(state as any, next as any)[2]).toBe(renderCss({} as any, state as any)[2])
})

test('legacy renderer keeps stylesheet-based horizontal geometry', () => {
  const state = {
    deltaX: 0,
    deltaY: 0,
    finalDeltaY: 0,
    gutterWidth: 0,
    height: 400,
    longestLineWidth: 500,
    minimumSliderSize: 24,
    rowHeight: 20,
    scrollBarHeight: 0,
    uid: 1,
    width: 200,
  }
  const next = { ...state, deltaX: 10, longestLineWidth: 600 }
  expect(renderCss(state as any, next as any, false)[2]).not.toBe(renderCss({} as any, state as any, false)[2])
})

test('insets the text with a margin when no gutter is shown', () => {
  const state = { gutterWidth: 6, rowHeight: 20, scrollBarHeight: 0, uid: 1 }
  const css = renderCss({} as any, state as any)[2]
  expect(css).toContain('.Editor[data-uid="1"] .EditorContent { margin-left: 6px; }\n')
  expect(css).not.toContain('.Gutter {')
})

test('sets the gutter width instead of an inset when the gutter is shown', () => {
  const state = { gutterWidth: 30, rowHeight: 20, scrollBarHeight: 0, uid: 1 }
  const css = renderCss({} as any, state as any)[2]
  expect(css).toContain('.Editor[data-uid="1"] .Gutter { width: 30px; }\n')
  expect(css).not.toContain('.EditorContent {')
})
