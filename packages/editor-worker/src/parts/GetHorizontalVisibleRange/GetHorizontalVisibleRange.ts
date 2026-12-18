import * as HorizontalLineCache from '../HorizontalLineCache/HorizontalLineCache.ts'

export interface HorizontalVisibleRange {
  readonly end: number
  readonly segments?: readonly number[]
  readonly start: number
}

interface MeasuredRange {
  readonly difference: number
  readonly end: number
  readonly start: number
}

// Grapheme boundaries of a line: at(0) is 0 and at(count - 1) is the line length.
interface Boundaries {
  readonly at: (index: number) => number
  readonly count: number
}

const defaultThreshold = 500
// Long rows are measured in chunks of this many graphemes. The chunk widths are
// cached per line, so a scroll frame only measures text inside a single chunk.
const chunkSize = 1024

const computeSegments = (line: string): readonly number[] => {
  if (typeof Intl.Segmenter === 'function') {
    // @ts-ignore
    return [...Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(line), ({ index }) => index), line.length]
  }
  const segments = [0]
  let index = 0
  for (const segment of line) {
    index += segment.length
    segments.push(index)
  }
  return segments
}

const fromArray = (segments: readonly number[]): Boundaries => {
  return {
    at: (index) => segments[index],
    count: segments.length,
  }
}

const getBoundaries = (line: string, suppliedSegments?: readonly number[]): Boundaries => {
  if (suppliedSegments) {
    return fromArray(suppliedSegments)
  }
  const cached = HorizontalLineCache.getSegments(line)
  if (cached) {
    return fromArray(cached)
  }
  // Printable ASCII and tabs have one UTF-16 unit per grapheme: no allocation needed.
  if (HorizontalLineCache.isSimpleAscii(line)) {
    return {
      at: (index) => index,
      count: line.length + 1,
    }
  }
  const segments = computeSegments(line)
  HorizontalLineCache.setSegments(line, segments)
  return fromArray(segments)
}

// Returns the first index in [low, high) for which the predicate is true, or high.
const findFirst = (low: number, high: number, predicate: (index: number) => boolean): number => {
  while (low < high) {
    const middle = Math.floor((low + high) / 2)
    if (predicate(middle)) {
      high = middle
    } else {
      low = middle + 1
    }
  }
  return low
}

const isValidTabSize = (tabSize: number): boolean => Number.isFinite(tabSize) && tabSize >= 0

const getCharacterWidth = (line: string, start: number, end: number, tabSize: number): number => {
  if (end - start === 1 && line.codePointAt(start) === 9) {
    return tabSize
  }
  // Grapheme clusters such as combining characters and ZWJ emoji are indivisible.
  // Treat each cluster as one display column; the extra cluster below is a safe overscan.
  return 1
}

export const getHorizontalDisplayColumn = (line: string, sourceColumn: number, tabSize: number, suppliedSegments?: readonly number[]): number => {
  if (sourceColumn <= 0) {
    return 0
  }
  const boundaries = getBoundaries(line, suppliedSegments)
  if (boundaries.count === 0) {
    return 0
  }
  // Every complete grapheme before the source column counts with its UTF-16 length,
  // except tabs, which are always graphemes of their own and count as tabSize.
  const lastIndex = findFirst(1, boundaries.count, (index) => boundaries.at(index) > sourceColumn) - 1
  const first = boundaries.at(0)
  const last = boundaries.at(lastIndex)
  return last - first + (tabSize - 1) * HorizontalLineCache.countTabs(line, first, last)
}

const getHorizontalVisibleRangeLinear = (
  line: string,
  boundaries: Boundaries,
  targetStart: number,
  targetEnd: number,
  tabSize: number,
): HorizontalVisibleRange => {
  let column = 0
  let index = 0
  let start = 0
  let started = false
  for (let i = 0; i < boundaries.count - 1; i++) {
    const segmentIndex = boundaries.at(i)
    const segmentEnd = boundaries.at(i + 1)
    const nextColumn = column + getCharacterWidth(line, segmentIndex, segmentEnd, tabSize)
    if (!started && nextColumn <= targetStart) {
      column = nextColumn
      index = segmentEnd
      start = index
      continue
    }
    if (!started) {
      start = segmentIndex
      started = true
    }
    index = segmentEnd
    column = nextColumn
    if (column >= targetEnd) {
      break
    }
  }
  if (!started) {
    start = index
  }
  // Keep one extra complete grapheme to cover fractional offsets and avoid a blank edge.
  if (index < line.length) {
    const nextSegmentIndex = findFirst(0, boundaries.count, (i) => boundaries.at(i) >= index)
    if (nextSegmentIndex < boundaries.count - 1) {
      index = boundaries.at(nextSegmentIndex + 1)
    }
  }
  return {
    end: index,
    start,
  }
}

export const getHorizontalVisibleRange = (
  line: string,
  deltaX: number,
  width: number,
  averageCharWidth: number,
  tabSize: number,
  threshold = defaultThreshold,
  suppliedSegments?: readonly number[],
): HorizontalVisibleRange => {
  if (line.length <= threshold) {
    return { end: line.length, start: 0 }
  }
  const boundaries = getBoundaries(line, suppliedSegments)
  const charWidth = averageCharWidth > 0 ? averageCharWidth : 1
  const scrollOffset = Math.max(0, Number.isFinite(deltaX) ? deltaX : 0)
  const viewportWidth = Number.isFinite(width) ? Math.max(0, width) : Infinity
  const targetStart = scrollOffset / charWidth
  const targetEnd = (scrollOffset + viewportWidth) / charWidth
  if (!isValidTabSize(tabSize) || boundaries.count === 0) {
    return getHorizontalVisibleRangeLinear(line, boundaries, targetStart, targetEnd, tabSize)
  }
  // Each grapheme is one column and each tab is tabSize columns, so the column of a
  // boundary is monotonic and can be found with a binary search instead of a scan.
  const first = boundaries.at(0)
  const getColumn = (index: number): number => index + (tabSize - 1) * HorizontalLineCache.countTabs(line, first, boundaries.at(index))
  const lastIndex = boundaries.count - 1
  const startIndex = findFirst(0, lastIndex, (index) => getColumn(index + 1) > targetStart)
  if (startIndex === lastIndex) {
    const end = boundaries.at(lastIndex)
    return { end, start: end }
  }
  const endIndex = findFirst(startIndex + 1, lastIndex, (index) => getColumn(index) >= targetEnd)
  let end = boundaries.at(endIndex)
  // Keep one extra complete grapheme to cover fractional offsets and avoid a blank edge.
  if (end < line.length && endIndex < lastIndex) {
    end = boundaries.at(endIndex + 1)
  }
  return {
    end,
    start: boundaries.at(startIndex),
  }
}

export const getHorizontalVisibleRangeMeasured = async (
  line: string,
  deltaX: number,
  width: number,
  averageCharWidth: number,
  tabSize: number,
  threshold: number,
  measureWidth: (text: string) => Promise<number>,
): Promise<MeasuredRange> => {
  const [range] = await getHorizontalVisibleRangesMeasured([{ averageCharWidth, deltaX, line, tabSize, threshold, width }], async (texts) =>
    Promise.all(texts.map(measureWidth)),
  )
  return range
}

interface MeasuredRangeRequest {
  readonly averageCharWidth: number
  // Identifies font settings; measured widths are reused across calls with the same key.
  readonly cacheKey?: string
  readonly deltaX: number
  readonly line: string
  // When set, printable ASCII text is known to be exactly `length * monospaceCharWidth` wide.
  readonly monospaceCharWidth?: number
  readonly segments?: readonly number[]
  readonly tabSize: number
  readonly threshold: number
  readonly width: number
}

interface SearchCursor {
  high: number
  readonly isStart: boolean
  low: number
  // Width at boundary index low - 1 (0 while low is 0).
  lowWidth: number
  readonly target: number
}

interface LineSearch {
  readonly boundaries: Boundaries
  readonly chunkCount: number
  readonly end: SearchCursor
  readonly endTarget: number
  readonly getFastWidth: ((index: number) => number) | undefined
  nextChunkBatch: number
  readonly request: MeasuredRangeRequest
  readonly requestIndex: number
  readonly scrollOffset: number
  readonly start: SearchCursor
  readonly widths: HorizontalLineCache.WidthCache
}

interface PendingMeasurement {
  readonly apply: (width: number) => void
  readonly text: string
}

const expandTabs = (text: string, tabSize: number): string => {
  return text.replaceAll('\t', () => ' '.repeat(tabSize))
}

const getChunkBoundaryIndex = (search: LineSearch, chunkIndex: number): number => {
  return Math.min(chunkIndex * chunkSize, search.boundaries.count - 1)
}

const getKnownWidth = (search: LineSearch, index: number): number | undefined => {
  if (index === 0) {
    return 0
  }
  if (search.getFastWidth) {
    return search.getFastWidth(index)
  }
  const { chunkWidths, points } = search.widths
  if (index % chunkSize === 0 && index / chunkSize < chunkWidths.length) {
    return chunkWidths[index / chunkSize]
  }
  if (index === search.boundaries.count - 1 && chunkWidths.length === search.chunkCount + 1) {
    return chunkWidths[search.chunkCount]
  }
  return points.get(index)
}

const goesRight = (cursor: SearchCursor, width: number): boolean => {
  return cursor.isStart ? width <= cursor.target : width < cursor.target
}

const isCovered = (search: LineSearch): boolean => {
  const { chunkWidths } = search.widths
  return chunkWidths.length === search.chunkCount + 1 || chunkWidths.at(-1)! > search.endTarget
}

// Measure further chunks of the line until the known chunk widths reach past the viewport.
const addChunkMeasurements = (search: LineSearch, pending: PendingMeasurement[]): void => {
  const { boundaries, chunkCount, request, widths } = search
  const { chunkWidths } = widths
  const known = chunkWidths.length - 1
  const charWidth = request.averageCharWidth > 0 ? request.averageCharWidth : 1
  const estimate = Number.isFinite(search.endTarget) ? Math.ceil((search.endTarget - chunkWidths[known]) / (chunkSize * charWidth)) + 1 : Infinity
  const count = Math.min(chunkCount - known, Math.max(estimate, search.nextChunkBatch))
  search.nextChunkBatch = Math.min(chunkCount, search.nextChunkBatch * 2)
  const chunkTexts: string[] = []
  for (let chunkIndex = known; chunkIndex < known + count; chunkIndex++) {
    const start = boundaries.at(getChunkBoundaryIndex(search, chunkIndex))
    const end = boundaries.at(getChunkBoundaryIndex(search, chunkIndex + 1))
    chunkTexts.push(expandTabs(request.line.slice(start, end), request.tabSize))
  }
  const chunkResults: number[] = []
  for (const text of chunkTexts) {
    pending.push({
      apply: (width) => {
        chunkResults.push(width)
        // A concurrent call may already have extended the shared cache.
        if (chunkResults.length !== chunkTexts.length || chunkWidths.length !== known + 1) {
          return
        }
        let total = chunkWidths[known]
        for (const chunkWidth of chunkResults) {
          total += chunkWidth
          chunkWidths.push(total)
        }
      },
      text,
    })
  }
}

// Use the known chunk widths to narrow a search to a single chunk.
const narrowCursor = (search: LineSearch, cursor: SearchCursor): void => {
  const { chunkWidths } = search.widths
  const chunkIndex = findFirst(0, chunkWidths.length, (index) => !goesRight(cursor, chunkWidths[index]))
  if (chunkIndex < chunkWidths.length) {
    cursor.high = Math.min(cursor.high, getChunkBoundaryIndex(search, chunkIndex))
  }
  if (chunkIndex === 0) {
    return
  }
  const low = getChunkBoundaryIndex(search, chunkIndex - 1) + 1
  if (low <= cursor.low) {
    return
  }
  cursor.low = low
  cursor.lowWidth = chunkWidths[chunkIndex - 1]
}

const advanceCursor = (search: LineSearch, cursor: SearchCursor, pending: PendingMeasurement[], requested: Set<number>): void => {
  while (cursor.low < cursor.high) {
    const middle = Math.floor((cursor.low + cursor.high) / 2)
    const width = getKnownWidth(search, middle)
    if (width === undefined) {
      if (!requested.has(middle)) {
        requested.add(middle)
        const chunkIndex = Math.floor(middle / chunkSize)
        const chunkStart = search.widths.chunkWidths[chunkIndex]
        const { boundaries, request, widths } = search
        const text = request.line.slice(boundaries.at(chunkIndex * chunkSize), boundaries.at(middle))
        pending.push({
          apply: (measured) => {
            widths.points.set(middle, chunkStart + measured)
          },
          text: expandTabs(text, request.tabSize),
        })
      }
      return
    }
    if (goesRight(cursor, width)) {
      cursor.low = middle + 1
      cursor.lowWidth = width
    } else {
      cursor.high = middle
    }
  }
}

const getShortRange = (request: MeasuredRangeRequest): MeasuredRange => {
  return {
    difference: getHorizontalVisibleDifference(request.line, 0, request.deltaX, request.averageCharWidth, request.tabSize, []),
    end: request.line.length,
    start: 0,
  }
}

const getApproximateRange = (request: MeasuredRangeRequest): MeasuredRange => {
  const segments = request.segments || HorizontalLineCache.getSegments(request.line)
  const range = getHorizontalVisibleRange(
    request.line,
    request.deltaX,
    request.width,
    request.averageCharWidth,
    request.tabSize,
    request.threshold,
    segments,
  )
  return {
    ...range,
    difference: getHorizontalVisibleDifference(request.line, range.start, request.deltaX, request.averageCharWidth, request.tabSize, segments),
  }
}

const createLineSearch = (request: MeasuredRangeRequest, requestIndex: number): LineSearch => {
  const { line, monospaceCharWidth, tabSize } = request
  const boundaries = getBoundaries(line, request.segments)
  const scrollOffset = Math.max(0, Number.isFinite(request.deltaX) ? request.deltaX : 0)
  const viewportWidth = Number.isFinite(request.width) ? Math.max(0, request.width) : Infinity
  const endTarget = scrollOffset + viewportWidth
  // Monospace printable ASCII is measured as `expanded length * charWidth`; compute it
  // directly instead of measuring ever longer prefixes of the line.
  const isFast = monospaceCharWidth !== undefined && Number.isSafeInteger(tabSize) && tabSize >= 0 && HorizontalLineCache.isSimpleAscii(line)
  const getFastWidth = isFast
    ? (index: number): number => {
        const offset = boundaries.at(index)
        return (offset + (tabSize - 1) * HorizontalLineCache.countTabs(line, 0, offset)) * monospaceCharWidth
      }
    : undefined
  return {
    boundaries,
    chunkCount: Math.ceil((boundaries.count - 1) / chunkSize),
    end: { high: boundaries.count, isStart: false, low: 0, lowWidth: 0, target: endTarget },
    endTarget,
    getFastWidth,
    nextChunkBatch: 1,
    request,
    requestIndex,
    scrollOffset,
    start: { high: boundaries.count, isStart: true, low: 0, lowWidth: 0, target: scrollOffset },
    widths: isFast ? { chunkWidths: [0], points: new Map() } : HorizontalLineCache.getWidthCache(line, request.cacheKey),
  }
}

const getSearchResult = (search: LineSearch): MeasuredRange => {
  const { boundaries, request } = search
  const startBoundary = Math.max(0, search.start.low - 1)
  const endBoundary = Math.min(boundaries.count - 1, search.end.low)
  const start = boundaries.at(startBoundary)
  let end = boundaries.at(endBoundary)
  if (end < request.line.length) {
    end = boundaries.at(Math.min(boundaries.count - 1, endBoundary + 1))
  }
  return {
    difference: search.start.lowWidth - search.scrollOffset,
    end,
    start,
  }
}

const measurePending = async (
  pending: readonly PendingMeasurement[],
  measureWidths: (texts: readonly string[]) => Promise<readonly number[]>,
): Promise<void> => {
  const measuredWidths = await measureWidths(pending.map(({ text }) => text))
  if (measuredWidths.length !== pending.length) {
    throw new Error('Text measurement returned an unexpected number of widths')
  }
  for (let i = 0; i < pending.length; i++) {
    pending[i].apply(measuredWidths[i])
  }
}

export const getHorizontalVisibleRangesMeasured = async (
  requests: readonly MeasuredRangeRequest[],
  measureWidths: (texts: readonly string[]) => Promise<readonly number[]>,
): Promise<readonly MeasuredRange[]> => {
  const results: MeasuredRange[] = []
  const searches: LineSearch[] = []
  for (let i = 0; i < requests.length; i++) {
    const request = requests[i]
    if (request.line.length <= request.threshold) {
      results[i] = getShortRange(request)
      continue
    }
    const search = createLineSearch(request, i)
    if (search.getFastWidth) {
      // Fast rows never need the measurement worker.
      advanceCursor(search, search.start, [], new Set())
      advanceCursor(search, search.end, [], new Set())
      results[i] = getSearchResult(search)
      continue
    }
    searches.push(search)
  }
  try {
    // Phase 1: make sure chunk widths are known up to the end of the viewport.
    while (true) {
      const pending: PendingMeasurement[] = []
      for (const search of searches) {
        if (!isCovered(search)) {
          addChunkMeasurements(search, pending)
        }
      }
      if (pending.length === 0) {
        break
      }
      await measurePending(pending, measureWidths)
    }
    // Phase 2: binary search within a single chunk, batching measurements across rows.
    for (const search of searches) {
      narrowCursor(search, search.start)
      narrowCursor(search, search.end)
    }
    while (true) {
      const pending: PendingMeasurement[] = []
      for (const search of searches) {
        const requested = new Set<number>()
        advanceCursor(search, search.start, pending, requested)
        advanceCursor(search, search.end, pending, requested)
      }
      if (pending.length === 0) {
        break
      }
      await measurePending(pending, measureWidths)
    }
    for (const search of searches) {
      results[search.requestIndex] = getSearchResult(search)
    }
  } catch {
    // Keep the existing approximate range fallback when worker measurement fails.
    for (const search of searches) {
      results[search.requestIndex] = getApproximateRange(search.request)
    }
  }
  return results
}

export const getHorizontalVisibleDifference = (
  line: string,
  start: number,
  deltaX: number,
  averageCharWidth: number,
  tabSize: number,
  segments?: readonly number[],
): number => {
  const charWidth = averageCharWidth > 0 ? averageCharWidth : 1
  const scrollOffset = Number.isFinite(deltaX) ? deltaX : 0
  return getHorizontalDisplayColumn(line, start, tabSize, segments) * charWidth - scrollOffset
}
