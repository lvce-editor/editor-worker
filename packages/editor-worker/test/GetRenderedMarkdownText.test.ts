import { expect, test } from '@jest/globals'
import * as GetRenderedMarkdownText from '../src/parts/GetRenderedMarkdownText/GetRenderedMarkdownText.ts'
import * as VirtualDomElements from '../src/parts/VirtualDomElements/VirtualDomElements.ts'
import { text } from '../src/parts/VirtualDomHelpers/VirtualDomHelpers.ts'

const element = (type: number, childCount: number) => ({ childCount, type })

test('omits link URLs and keeps only the link text', () => {
  const dom = [element(VirtualDomElements.P, 3), text('Read '), element(VirtualDomElements.A, 1), text('MDN Reference'), text(' for details')]
  expect(GetRenderedMarkdownText.getRenderedMarkdownText(dom)).toBe('Read MDN Reference for details')
})

test('separates paragraphs with line breaks', () => {
  const dom = [element(VirtualDomElements.Div, 2), element(VirtualDomElements.P, 1), text('First'), element(VirtualDomElements.P, 1), text('Second')]
  expect(GetRenderedMarkdownText.getRenderedMarkdownText(dom)).toBe('First\nSecond')
})

test('keeps code block lines and drops fence markers', () => {
  const dom = [element(VirtualDomElements.Pre, 1), text('const answer = 42\n  return answer')]
  expect(GetRenderedMarkdownText.getRenderedMarkdownText(dom)).toBe('const answer = 42\n  return answer')
})

test('separates list items and honors explicit line breaks', () => {
  const dom = [
    element(VirtualDomElements.Ul, 2),
    element(VirtualDomElements.Li, 1),
    text('one'),
    element(VirtualDomElements.Li, 1),
    text('two'),
    element(VirtualDomElements.P, 3),
    text('a'),
    element(VirtualDomElements.Br, 0),
    text('b'),
  ]
  expect(GetRenderedMarkdownText.getRenderedMarkdownText(dom)).toBe('one\ntwo\na\nb')
})

test('collapses whitespace between block elements', () => {
  const dom = [element(VirtualDomElements.P, 1), text('  first \n  '), element(VirtualDomElements.P, 1), text('second')]
  expect(GetRenderedMarkdownText.getRenderedMarkdownText(dom)).toBe('first\nsecond')
})

test('returns an empty string when nothing is displayed', () => {
  expect(GetRenderedMarkdownText.getRenderedMarkdownText([])).toBe('')
  expect(GetRenderedMarkdownText.getRenderedMarkdownText([element(VirtualDomElements.Img, 0)])).toBe('')
})
