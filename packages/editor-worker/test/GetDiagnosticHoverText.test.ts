import { expect, test } from '@jest/globals'
import * as GetDiagnosticHoverText from '../src/parts/GetDiagnosticHoverText/GetDiagnosticHoverText.ts'

test('appends source and code to the message', () => {
  expect(GetDiagnosticHoverText.getDiagnosticHoverText({ code: 'rule-a', message: 'Example', source: 'diagnostic-test' })).toBe(
    'Example diagnostic-test (rule-a)',
  )
})

test('does not render undefined when source and code are missing', () => {
  expect(GetDiagnosticHoverText.getDiagnosticHoverText({ message: 'Example' })).toBe('Example')
})

test('keeps a numeric code without a source', () => {
  expect(GetDiagnosticHoverText.getDiagnosticHoverText({ code: 521, message: 'Comments are not permitted in JSON.' })).toBe(
    'Comments are not permitted in JSON. (521)',
  )
})

test('reserves the vertical padding of the diagnostic block', () => {
  expect(GetDiagnosticHoverText.diagnosticHoverChromeHeight).toBe(8)
})
