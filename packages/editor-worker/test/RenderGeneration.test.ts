import { expect, test } from '@jest/globals'
import * as RenderGeneration from '../src/parts/RenderGeneration/RenderGeneration.ts'

test('counts renders per editor instance', () => {
  const first = {}
  const second = {}
  RenderGeneration.increment(first)
  RenderGeneration.increment(first)
  RenderGeneration.increment(undefined)

  expect(RenderGeneration.get(first)).toBe(2)
  expect(RenderGeneration.get(second)).toBe(0)
})
