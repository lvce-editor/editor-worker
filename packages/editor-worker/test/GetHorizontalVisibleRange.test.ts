import { expect, jest, test } from '@jest/globals'
import * as GetHorizontalVisibleRange from '../src/parts/GetHorizontalVisibleRange/GetHorizontalVisibleRange.ts'

const combiningAcuteAccent = '\u{301}'
const womanTechnologist = '\u{1F469}\u{200D}\u{1F4BB}'

test('does not segment short rows or the start of a line while rendering selections', () => {
  const segmenter = jest.spyOn(Intl, 'Segmenter').mockImplementation(() => {
    throw new Error('unexpected grapheme segmentation')
  })
  try {
    const line = 'tàste füße 👩‍💻'
    expect(GetHorizontalVisibleRange.getHorizontalDisplayColumn(line, 0, 2)).toBe(0)
    expect(GetHorizontalVisibleRange.getHorizontalVisibleRange(line, 0, 10, 1, 2)).toStrictEqual({ end: line.length, start: 0 })
    expect(segmenter).not.toHaveBeenCalled()
  } finally {
    segmenter.mockRestore()
  }
})

test('keeps lines at or below the configured threshold on the normal rendering path', () => {
  expect(GetHorizontalVisibleRange.getHorizontalVisibleRange('short', 0, 2, 1, 2, 5)).toStrictEqual({
    end: 5,
    start: 0,
  })
})

test('clips long lines around the horizontally scrolled viewport with overscan', () => {
  expect(GetHorizontalVisibleRange.getHorizontalVisibleRange('0123456789', 4, 3, 1, 2, 5)).toStrictEqual({
    end: 8,
    start: 4,
  })
})

test('never splits a combining sequence or a multi-code-point emoji', () => {
  const line = `ae${combiningAcuteAccent}b👩‍💻cdef`
  const { end, start } = GetHorizontalVisibleRange.getHorizontalVisibleRange(line, 2, 1, 1, 2, 5)
  expect(line.slice(start, end)).toBe('b👩‍💻')
})

test('uses supplied worker grapheme boundaries for display columns and ranges', () => {
  const line = `a${combiningAcuteAccent}${womanTechnologist}bcdef`
  const segments = [0, 2, 7, 8, 9, 10, 11, 12]
  expect(GetHorizontalVisibleRange.getHorizontalDisplayColumn(line, 7, 2, segments)).toBe(7)
  expect(GetHorizontalVisibleRange.getHorizontalVisibleRange(line, 2, 1, 1, 2, 5, segments)).toStrictEqual({
    end: 9,
    start: 7,
  })
})

test('uses measured prefix widths for proportional text and partial tokens', async () => {
  const line = 'abWXYZ'
  const characterWidths: Record<string, number> = { a: 1, b: 3, W: 4, X: 2, Y: 2, Z: 2 }
  const measureWidth = async (text: string) => [...text].reduce((total, character) => total + (characterWidths[character] || 0), 0)
  const range = await GetHorizontalVisibleRange.getHorizontalVisibleRangeMeasured(line, 4, 2, 1, 2, 2, measureWidth)
  expect(range).toStrictEqual({ difference: 0, end: 4, start: 2 })
})

test('keeps worker grapheme boundaries when measuring long rows', async () => {
  const line = `a${combiningAcuteAccent}${womanTechnologist}bcdef`
  const segments = [0, 2, 7, 8, 9, 10, 11, 12]
  const [range] = await GetHorizontalVisibleRange.getHorizontalVisibleRangesMeasured(
    [{ averageCharWidth: 1, deltaX: 2, line, segments, tabSize: 2, threshold: 5, width: 1 }],
    async (texts) => texts.map((text) => [...text].length),
  )
  const boundaries = new Set(segments)
  expect(boundaries.has(range.start)).toBe(true)
  expect(boundaries.has(range.end)).toBe(true)
})

test('batches independent prefix searches across long rows', async () => {
  const lines = ['abWXYZ', 'aWbXYZ']
  const characterWidths: Record<string, number> = { a: 1, b: 3, W: 4, X: 2, Y: 2, Z: 2 }
  const batches: string[][] = []
  const measureWidths = async (texts: readonly string[]) => {
    batches.push([...texts])
    return texts.map((text) => [...text].reduce((total, character) => total + (characterWidths[character] || 0), 0))
  }
  const ranges = await GetHorizontalVisibleRange.getHorizontalVisibleRangesMeasured(
    lines.map((line) => ({ averageCharWidth: 1, deltaX: 4, line, tabSize: 2, threshold: 2, width: 2 })),
    measureWidths,
  )
  expect(ranges).toStrictEqual([
    { difference: 0, end: 4, start: 2 },
    { difference: -3, end: 4, start: 1 },
  ])
  expect(batches.some((batch) => batch.length > 1)).toBe(true)
})

test('keeps short rows off the measurement worker and returns an empty result for no rows', async () => {
  const measureWidths = jest.fn(async (texts: readonly string[]) => texts.map((text) => text.length))
  await expect(
    GetHorizontalVisibleRange.getHorizontalVisibleRangesMeasured(
      [{ averageCharWidth: 1, deltaX: 0, line: 'short', tabSize: 2, threshold: 5, width: 10 }],
      measureWidths,
    ),
  ).resolves.toStrictEqual([{ difference: 0, end: 5, start: 0 }])
  await expect(GetHorizontalVisibleRange.getHorizontalVisibleRangesMeasured([], measureWidths)).resolves.toStrictEqual([])
  expect(measureWidths).not.toHaveBeenCalled()
})

test('batches long rows when short rows share the viewport', async () => {
  const measureWidths = jest.fn(async (texts: readonly string[]) => texts.map((text) => text.length))
  const ranges = await GetHorizontalVisibleRange.getHorizontalVisibleRangesMeasured(
    [
      { averageCharWidth: 1, deltaX: 0, line: 'short', tabSize: 2, threshold: 5, width: 10 },
      { averageCharWidth: 1, deltaX: 4, line: '0123456789', tabSize: 2, threshold: 5, width: 3 },
    ],
    measureWidths,
  )
  expect(ranges[0]).toStrictEqual({ difference: 0, end: 5, start: 0 })
  expect(ranges[1].start).toBe(4)
  expect(measureWidths).toHaveBeenCalled()
})

test('falls back to approximate ranges when a measurement batch fails', async () => {
  await expect(
    GetHorizontalVisibleRange.getHorizontalVisibleRangesMeasured(
      [{ averageCharWidth: 1, deltaX: 4, line: '0123456789', tabSize: 2, threshold: 5, width: 3 }],
      async () => {
        throw new Error('worker unavailable')
      },
    ),
  ).resolves.toStrictEqual([{ difference: 0, end: 8, start: 4 }])
})

test('ASCII horizontal ranges do not initialize ICU grapheme segmentation', async () => {
  const segmenter = jest.spyOn(Intl, 'Segmenter').mockImplementation(() => {
    throw new Error('ASCII should not need ICU')
  })
  try {
    expect(GetHorizontalVisibleRange.getHorizontalVisibleRange('hello world', 0, 80, 1, 4)).toStrictEqual({ end: 11, start: 0 })
    expect(GetHorizontalVisibleRange.getHorizontalDisplayColumn('a\tb', 2, 4)).toBe(5)
    const [range] = await GetHorizontalVisibleRange.getHorizontalVisibleRangesMeasured(
      [{ averageCharWidth: 1, deltaX: 0, line: 'hello world', tabSize: 4, threshold: 500, width: 80 }],
      async () => {
        throw new Error('Short lines should not need measurement')
      },
    )
    expect(range).toStrictEqual({ difference: 0, end: 11, start: 0 })
  } finally {
    segmenter.mockRestore()
  }
})

test.each([
  '',
  '\t',
  'hello world',
  Array.from({ length: 95 }, (_, index) => String.fromCodePoint(index + 32)).join(''),
  'a\r\nb',
  `a${combiningAcuteAccent}👩‍💻`,
])('preserves grapheme display columns for %p', (line) => {
  const segments = Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(line), ({ index }) => index)
  segments.push(line.length)
  for (let index = 0; index <= line.length; index++) {
    expect(GetHorizontalVisibleRange.getHorizontalDisplayColumn(line, index, 4)).toBe(
      GetHorizontalVisibleRange.getHorizontalDisplayColumn(line, index, 4, segments),
    )
  }
})

const createRandom = (seed: number) => () => {
  seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648
  return seed / 2_147_483_648
}

// Brute force: measure every expanded prefix of the row.
const getReferenceRange = (line: string, deltaX: number, width: number, charWidth: number, tabSize: number) => {
  const widths = Array.from({ length: line.length + 1 }, (_, index) => line.slice(0, index).replaceAll('\t', ' '.repeat(tabSize)).length * charWidth)
  let startBoundary = 0
  while (startBoundary + 1 < widths.length && widths[startBoundary + 1] <= deltaX) {
    startBoundary++
  }
  let endBoundary = 0
  while (endBoundary < line.length && widths[endBoundary] < deltaX + width) {
    endBoundary++
  }
  return {
    difference: widths[startBoundary] - deltaX,
    end: Math.min(line.length, endBoundary < line.length ? endBoundary + 1 : endBoundary),
    start: startBoundary,
  }
}

test('computes monospace ASCII and chunked measured ranges like measuring every prefix', async () => {
  const random = createRandom(7)
  const characters = 'abc \t{}'
  const line = Array.from({ length: 3500 }, () => characters[Math.floor(random() * characters.length)]).join('')
  const measureWidths = jest.fn(async (texts: readonly string[]) => texts.map((text) => text.length * 7))
  for (const deltaX of [0, 1, 6.5, 700, 7168, 7175, 14_336.25, 20_000, 26_000, 1_000_000]) {
    const expected = getReferenceRange(line, deltaX, 70, 7, 4)
    const request = { averageCharWidth: 7, deltaX, line, tabSize: 4, threshold: 500, width: 70 }
    const [fast] = await GetHorizontalVisibleRange.getHorizontalVisibleRangesMeasured([{ ...request, monospaceCharWidth: 7 }], async () => {
      throw new Error('monospace ASCII does not need measurement')
    })
    expect(fast).toStrictEqual(expected)
    const [measured] = await GetHorizontalVisibleRange.getHorizontalVisibleRangesMeasured([request], measureWidths)
    expect(measured).toStrictEqual(expected)
  }
  for (const [texts] of measureWidths.mock.calls) {
    for (const text of texts) {
      // Rows are measured in chunks instead of ever longer prefixes.
      expect(text.length).toBeLessThanOrEqual(1024 * 4)
    }
  }
})

test('reuses chunk and prefix measurements of long rows with the same cache key', async () => {
  const line = 'é'.repeat(5000)
  const measureWidths = jest.fn(async (texts: readonly string[]) => texts.map((text) => text.length * 2))
  const request = { averageCharWidth: 2, cacheKey: 'reuse-test', deltaX: 6000, line, tabSize: 2, threshold: 500, width: 100 }
  const [first] = await GetHorizontalVisibleRange.getHorizontalVisibleRangesMeasured([request], measureWidths)
  expect(first).toStrictEqual({ difference: 0, end: 3051, start: 3000 })
  const callCount = measureWidths.mock.calls.length
  const [second] = await GetHorizontalVisibleRange.getHorizontalVisibleRangesMeasured([request], measureWidths)
  expect(second).toStrictEqual(first)
  expect(measureWidths.mock.calls).toHaveLength(callCount)
  const [scrolled] = await GetHorizontalVisibleRange.getHorizontalVisibleRangesMeasured([{ ...request, deltaX: 6010 }], measureWidths)
  expect(scrolled).toStrictEqual({ difference: 0, end: 3056, start: 3005 })
})

test('falls back to approximate ranges when chunk measurement fails', async () => {
  const line = 'é'.repeat(3000)
  await expect(
    GetHorizontalVisibleRange.getHorizontalVisibleRangesMeasured(
      [{ averageCharWidth: 1, deltaX: 2500, line, tabSize: 2, threshold: 500, width: 10 }],
      async () => {
        throw new Error('worker unavailable')
      },
    ),
  ).resolves.toStrictEqual([{ difference: 0, end: 2511, start: 2500 }])
})

test('display columns of long ASCII rows count tabs without allocating boundaries', () => {
  const line = 'ab\t'.repeat(2000)
  expect(GetHorizontalVisibleRange.getHorizontalDisplayColumn(line, 3000, 4)).toBe(3000 + 3 * 1000)
  expect(GetHorizontalVisibleRange.getHorizontalVisibleRange(line, 6000, 12, 1, 4, 500)).toStrictEqual({ end: 3007, start: 3000 })
})
