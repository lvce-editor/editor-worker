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
  expect(wordWrap?.options?.map((option) => option.id)).toStrictEqual(['on', 'off'])
  expect(lineNumbers?.value).toBe('on')
  expect(lineNumbers?.options?.map((option) => option.id)).toStrictEqual(['on', 'off'])
})

test('multi cursor modifier default matches its supported select options', () => {
  const multiCursorModifier = settings.find((setting) => setting.id === 'editor.multiCursorModifier')

  expect(multiCursorModifier?.value).toBe('alt')
  expect(multiCursorModifier?.options?.map((option) => option.id)).toStrictEqual(['alt', 'ctrlCmd'])
})

test('declares a numeric code lens delay with a 500 ms default', () => {
  expect(settings.filter(({ id }) => id === 'editor.codeLensDelay')).toStrictEqual([
    expect.objectContaining({ maximum: 10_000, minimum: 0, type: 'number', value: 500 }),
  ])
})

test('declares one Code Lens setting with a boolean opt-in default', () => {
  expect(settings.filter(({ id }) => id === 'editor.codeLens')).toStrictEqual([expect.objectContaining({ type: 'boolean', value: false })])
  expect(settings.some(({ id }) => id === 'editor.extensionCodeLens')).toBe(false)
})
