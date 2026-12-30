import { expect, test } from '@jest/globals'
import * as GetRenderedMarkdownText from '../src/parts/GetRenderedMarkdownText/GetRenderedMarkdownText.ts'
import * as VirtualDomElements from '../src/parts/VirtualDomElements/VirtualDomElements.ts'

test('omits link URLs and keeps only the link text', () => {
  const dom = [
    { childCount: 3, type: VirtualDomElements.P },
    { childCount: 0, text: 'Read ', type: VirtualDomElements.Text },
    { childCount: 1, type: VirtualDomElements.A },
    { childCount: 0, text: 'MDN Reference', type: VirtualDomElements.Text },
    { childCount: 0, text: ' for details', type: VirtualDomElements.Text },
  ]
  expect(GetRenderedMarkdownText.getRenderedMarkdownText(dom)).toBe('Read MDN Reference for details')
})

test('separates paragraphs with line breaks', () => {
  const dom = [
    { childCount: 1, type: VirtualDomElements.P },
    { childCount: 0, text: 'First', type: VirtualDomElements.Text },
    { childCount: 1, type: VirtualDomElements.P },
    { childCount: 0, text: 'Second', type: VirtualDomElements.Text },
  ]
  expect(GetRenderedMarkdownText.getRenderedMarkdownText(dom)).toBe('First\nSecond')
})

test('keeps code block lines and drops fence markers', () => {
  const dom = [
    { childCount: 1, type: VirtualDomElements.Pre },
    { childCount: 0, text: 'const answer = 42\n  return answer', type: VirtualDomElements.Text },
  ]
  expect(GetRenderedMarkdownText.getRenderedMarkdownText(dom)).toBe('const answer = 42\n  return answer')
})

test('separates list items and honors explicit line breaks', () => {
  const dom = [
    { childCount: 2, type: VirtualDomElements.Ul },
    { childCount: 1, type: VirtualDomElements.Li },
    { childCount: 0, text: 'one', type: VirtualDomElements.Text },
    { childCount: 1, type: VirtualDomElements.Li },
    { childCount: 0, text: 'two', type: VirtualDomElements.Text },
    { childCount: 3, type: VirtualDomElements.P },
    { childCount: 0, text: 'a', type: VirtualDomElements.Text },
    { childCount: 0, type: VirtualDomElements.Br },
    { childCount: 0, text: 'b', type: VirtualDomElements.Text },
  ]
  expect(GetRenderedMarkdownText.getRenderedMarkdownText(dom)).toBe('one\ntwo\na\nb')
})

test('collapses whitespace between block elements', () => {
  const dom = [
    { childCount: 1, type: VirtualDomElements.P },
    { childCount: 0, text: '  first \n  ', type: VirtualDomElements.Text },
    { childCount: 1, type: VirtualDomElements.P },
    { childCount: 0, text: 'second', type: VirtualDomElements.Text },
  ]
  expect(GetRenderedMarkdownText.getRenderedMarkdownText(dom)).toBe('first\nsecond')
})

test('returns an empty string when nothing is displayed', () => {
  expect(GetRenderedMarkdownText.getRenderedMarkdownText([])).toBe('')
  expect(GetRenderedMarkdownText.getRenderedMarkdownText([{ childCount: 0, type: VirtualDomElements.Img }])).toBe('')
})
