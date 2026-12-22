import { expect, test } from '@jest/globals'
import { commandMap } from '../src/parts/CommandMap/CommandMap.ts'
import * as Resize from '../src/parts/Resize/Resize.ts'

test('resize updates bounds and visible lines', () => {
  const state = {
    columnWidth: 9,
    deltaY: 0,
    finalDeltaY: 60,
    finalY: 3,
    height: 40,
    itemHeight: 20,
    lines: ['a', 'b', 'c', 'd', 'e'],
    maxLineY: 2,
    minimumSliderSize: 20,
    minLineY: 0,
    numberOfVisibleLines: 2,
    rowHeight: 20,
    scrollBarHeight: 20,
    width: 100,
    x: 1,
    y: 2,
  }

  expect(Resize.resize(state, { height: 60, width: 120, x: 10, y: 20 })).toStrictEqual({
    columnWidth: 9,
    deltaY: 0,
    finalDeltaY: 40,
    finalY: 2,
    height: 60,
    itemHeight: 20,
    lines: ['a', 'b', 'c', 'd', 'e'],
    maxLineY: 3,
    minimumSliderSize: 20,
    minLineY: 0,
    numberOfVisibleLines: 3,
    rowHeight: 20,
    scrollBarHeight: 36,
    width: 120,
    x: 10,
    y: 20,
  })
})

test('resize clamps scroll position when height increases', () => {
  const state = {
    columnWidth: 9,
    deltaY: 1800,
    finalDeltaY: 1800,
    finalY: 90,
    height: 200,
    itemHeight: 20,
    lines: Array.from({ length: 100 }, (_, index) => String(index)),
    maxLineY: 100,
    minimumSliderSize: 20,
    minLineY: 90,
    numberOfVisibleLines: 10,
    rowHeight: 20,
    scrollBarHeight: 20,
    width: 100,
    x: 1,
    y: 2,
  }

  expect(Resize.resize(state, { height: 400 })).toStrictEqual({
    columnWidth: 9,
    deltaY: 1600,
    finalDeltaY: 1600,
    finalY: 80,
    height: 400,
    itemHeight: 20,
    lines: Array.from({ length: 100 }, (_, index) => String(index)),
    maxLineY: 100,
    minimumSliderSize: 20,
    minLineY: 80,
    numberOfVisibleLines: 20,
    rowHeight: 20,
    scrollBarHeight: 80,
    width: 100,
    x: 1,
    y: 2,
  })
})

test('resize reserves minimap width while preserving the outer width', () => {
  const state = {
    columnWidth: 9,
    deltaY: 0,
    height: 100,
    itemHeight: 20,
    lines: ['a'],
    minimapEnabled: true,
    minimumSliderSize: 20,
    minLineY: 0,
    outerWidth: 800,
    rowHeight: 20,
    width: 800,
    x: 0,
    y: 0,
  }

  expect(Resize.resize(state, {})).toStrictEqual(expect.objectContaining({ outerWidth: 800, width: 680 }))
  expect(Resize.resize(state, { width: 900 })).toStrictEqual(expect.objectContaining({ outerWidth: 900, width: 780 }))
})

test('resize reserves breadcrumb height while preserving the outer height', () => {
  const state = {
    breadcrumbsEnabled: true,
    columnWidth: 9,
    deltaY: 0,
    height: 100,
    itemHeight: 20,
    lines: ['a', 'b', 'c', 'd', 'e'],
    minimumSliderSize: 20,
    minLineY: 0,
    outerHeight: 100,
    rowHeight: 20,
    width: 800,
    x: 0,
    y: 0,
  }

  expect(Resize.resize(state, {})).toStrictEqual(expect.objectContaining({ height: 78, numberOfVisibleLines: 3, outerHeight: 100 }))
  expect(Resize.resize(state, { height: 122 })).toStrictEqual(expect.objectContaining({ height: 100, numberOfVisibleLines: 5, outerHeight: 122 }))
})

test('resize is available as an editor command', () => {
  expect(commandMap['Editor.resize']).toBeDefined()
})
