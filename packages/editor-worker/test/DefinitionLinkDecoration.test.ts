import { expect, test } from '@jest/globals'
import * as DecorationType from '../src/parts/DecorationType/DecorationType.ts'
import * as DefinitionLinkDecoration from '../src/parts/DefinitionLinkDecoration/DefinitionLinkDecoration.ts'

test('set - adds a definition link decoration', () => {
  const editor = { decorations: [] }

  expect(DefinitionLinkDecoration.set(editor, 4, 6)).toStrictEqual({
    decorations: [4, 6, DecorationType.DefinitionLink, 0],
  })
})

test('set - preserves other decorations', () => {
  const editor = { decorations: [1, 3, DecorationType.Link, 0] }

  expect(DefinitionLinkDecoration.set(editor, 8, 5)).toStrictEqual({
    decorations: [1, 3, DecorationType.Link, 0, 8, 5, DecorationType.DefinitionLink, 0],
  })
})

test('set - replaces the previous definition link decoration', () => {
  const editor = { decorations: [1, 3, DecorationType.DefinitionLink, 0, 10, 2, DecorationType.Link, 0] }

  expect(DefinitionLinkDecoration.set(editor, 8, 5)).toStrictEqual({
    decorations: [10, 2, DecorationType.Link, 0, 8, 5, DecorationType.DefinitionLink, 0],
  })
})

test('set - returns the same editor when the decoration already matches', () => {
  const editor = { decorations: [4, 6, DecorationType.DefinitionLink, 0] }

  expect(DefinitionLinkDecoration.set(editor, 4, 6)).toBe(editor)
})

test('clear - removes only definition link decorations', () => {
  const editor = { decorations: [1, 3, DecorationType.Link, 0, 4, 6, DecorationType.DefinitionLink, 0] }

  expect(DefinitionLinkDecoration.clear(editor)).toStrictEqual({
    decorations: [1, 3, DecorationType.Link, 0],
  })
})

test('clear - returns the same editor when there is no definition link decoration', () => {
  const editor = { decorations: [1, 3, DecorationType.Link, 0] }

  expect(DefinitionLinkDecoration.clear(editor)).toBe(editor)
})
