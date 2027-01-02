import { expect, test } from '@jest/globals'
import { shiftCodeLensRows } from '../src/parts/EditorCodeLens/ShiftCodeLensRows.ts'

const lens = (id: number) => ({ extensionId: 'test', id, label: `lens ${id}`, providerId: 'test' })

const lines = ['a', 'b', 'c', 'd']

test('returns the same rows when the line count does not change', () => {
  const rows = { 1: [lens(1)] }
  expect(shiftCodeLensRows(lines, ['a', 'bb', 'c', 'd'], rows)).toBe(rows)
})

test('moves rows below an inserted line down and keeps rows above it', () => {
  const rows = { 0: [lens(1)], 3: [lens(2)] }
  expect(shiftCodeLensRows(lines, ['a', 'new', 'b', 'c', 'd'], rows)).toStrictEqual({ 0: [lens(1)], 4: [lens(2)] })
})

test('moves rows below a deleted line up and drops the row of the deleted line', () => {
  const rows = { 1: [lens(1)], 2: [lens(2)], 3: [lens(3)] }
  expect(shiftCodeLensRows(lines, ['a', 'c', 'd'], rows)).toStrictEqual({ 1: [lens(2)], 2: [lens(3)] })
})

test('drops rows inside a changed region when lines are added or removed there', () => {
  const rows = { 0: [lens(1)], 1: [lens(2)], 2: [lens(3)] }
  expect(shiftCodeLensRows(lines, ['a', 'x', 'y', 'c', 'd'], rows)).toStrictEqual({ 0: [lens(1)], 3: [lens(3)] })
})

test('drops rows that are beyond the end of the shorter document', () => {
  const rows = { 3: [lens(1)] }
  expect(shiftCodeLensRows(lines, ['a', 'b'], rows)).toStrictEqual({})
})
