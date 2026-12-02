import { expect, test } from '@jest/globals'
import { readFileSync } from 'node:fs'

interface EnumSetting {
  readonly id: string
  readonly options?: readonly { readonly id: string }[]
  readonly value: string
}

const settings = JSON.parse(readFileSync(new URL('../settings.json', import.meta.url), 'utf8')) as readonly EnumSetting[]

test('word wrap and line number defaults match their select options', () => {
  const wordWrap = settings.find((setting) => setting.id === 'editor.wordWrap')
  const lineNumbers = settings.find((setting) => setting.id === 'editor.lineNumbers')

  expect(wordWrap?.value).toBe('off')
  expect(wordWrap?.options?.map((option) => option.id)).toEqual(['on', 'off'])
  expect(lineNumbers?.value).toBe('on')
  expect(lineNumbers?.options?.map((option) => option.id)).toEqual(['on', 'off'])
})

test('multi cursor modifier default matches its supported select options', () => {
  const multiCursorModifier = settings.find((setting) => setting.id === 'editor.multiCursorModifier')

  expect(multiCursorModifier?.value).toBe('alt')
  expect(multiCursorModifier?.options?.map((option) => option.id)).toEqual(['alt', 'ctrlCmd'])
})

test('declares Extension Code Lens separately from the existing Code Lens setting', () => {
  expect(settings.filter(({ id }) => id === 'editor.codeLens')).toHaveLength(1)
  expect(settings.filter(({ id }) => id === 'editor.extensionCodeLens')).toEqual([expect.objectContaining({ type: 'boolean', value: false })])
})
