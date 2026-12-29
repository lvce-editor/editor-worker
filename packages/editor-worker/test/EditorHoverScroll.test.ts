import { afterEach, beforeEach, expect, jest, test } from '@jest/globals'
import { WidgetId } from '@lvce-editor/constants'
import * as EditorHoverDismissalState from '../src/parts/EditorHoverDismissalState/EditorHoverDismissalState.ts'
import * as EditorHoverScroll from '../src/parts/EditorHoverScroll/EditorHoverScroll.ts'
import * as EditorHoverState from '../src/parts/EditorHoverState/EditorHoverState.ts'
import * as WidgetRevision from '../src/parts/WidgetRevision/WidgetRevision.ts'

beforeEach(() => {
  jest.useFakeTimers()
})

afterEach(() => {
  EditorHoverState.clear()
  jest.useRealTimers()
})

const createEditor = (uid: number, overrides: Record<string, unknown> = {}) => {
  return {
    deltaX: 0,
    deltaY: 0,
    focus: 'FocusEditorText',
    focused: true,
    uid,
    widgets: [{ id: WidgetId.Hover, newState: {} }],
    ...overrides,
  }
}

test('dismissHoverOnScroll - keeps hover when the viewport does not move', () => {
  const before = createEditor(9001)
  const after = { ...before }
  const result = EditorHoverScroll.dismissHoverOnScroll(before, after)
  expect(result).toBe(after)
  expect(result.widgets).toHaveLength(1)
})

test('dismissHoverOnScroll - vertical scroll removes hover and keeps focus', () => {
  const before = createEditor(9002)
  const after = { ...before, deltaY: 120 }
  const result = EditorHoverScroll.dismissHoverOnScroll(before, after)
  expect(result.widgets).toStrictEqual([])
  expect(result.focus).toBe('FocusEditorText')
  expect(result.focused).toBe(true)
  expect(result.deltaY).toBe(120)
  expect(result.widgetRevision).toBe(WidgetRevision.get(9002))
  expect(WidgetRevision.get(9002)).toBeGreaterThan(0)
})

test('dismissHoverOnScroll - horizontal scroll removes hover', () => {
  const before = createEditor(9003)
  const after = { ...before, deltaX: 40 }
  const result = EditorHoverScroll.dismissHoverOnScroll(before, after)
  expect(result.widgets).toStrictEqual([])
  expect(result.deltaX).toBe(40)
})

test('dismissHoverOnScroll - leaves other widgets in place', () => {
  const completion = { id: WidgetId.Completion, newState: {} }
  const before = createEditor(9004, { widgets: [completion, { id: WidgetId.Hover, newState: {} }] })
  const after = { ...before, deltaY: 10 }
  const result = EditorHoverScroll.dismissHoverOnScroll(before, after)
  expect(result.widgets).toStrictEqual([completion])
})

test('dismissHoverOnScroll - without a hover widget returns the scrolled editor unchanged', () => {
  const before = createEditor(9005, { widgets: [] })
  const after = { ...before, deltaY: 50 }
  const result = EditorHoverScroll.dismissHoverOnScroll(before, after)
  expect(result).toBe(after)
  expect(WidgetRevision.get(9005)).toBe(0)
})

test('dismissHoverOnScroll - cancels a pending hover for this editor', () => {
  const uid = 9006
  const before = createEditor(uid)
  const after = { ...before, deltaY: 30 }
  const tokenBefore = EditorHoverState.get().token
  EditorHoverState.set({ uid }, -1, 10, 10, tokenBefore)
  EditorHoverScroll.dismissHoverOnScroll(before, after)
  expect(EditorHoverState.get().editor).toBeUndefined()
  expect(EditorHoverState.get().token).toBeGreaterThan(tokenBefore)
})

test('dismissHoverOnScroll - does not cancel a pending hover belonging to another editor', () => {
  const before = createEditor(9007)
  const after = { ...before, deltaY: 30 }
  const other = { uid: 9008 }
  EditorHoverState.set(other, -1, 10, 10, EditorHoverState.get().token)
  EditorHoverScroll.dismissHoverOnScroll(before, after)
  expect(EditorHoverState.get().editor).toBe(other)
  EditorHoverState.clear(other.uid)
})

test('dismissHoverOnScroll - cancels a scheduled hover dismissal for this editor', () => {
  const uid = 9009
  const before = createEditor(uid)
  const after = { ...before, deltaY: 30 }
  let dismissed = false
  EditorHoverDismissalState.set(uid, {
    timeout: setTimeout(() => {
      dismissed = true
    }, 5),
  })
  EditorHoverScroll.dismissHoverOnScroll(before, after)
  jest.advanceTimersByTime(30)
  expect(dismissed).toBe(false)
})
