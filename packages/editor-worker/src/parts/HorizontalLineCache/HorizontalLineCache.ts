// Horizontal virtualization repeatedly inspects the same long lines while the
// user scrolls. Cache line facts (ASCII-ness, tab positions, grapheme
// boundaries and measured widths) so that a scroll frame only does work that is
// proportional to the visible part of a line instead of the whole line.

export interface WidthCache {
  // Absolute widths at chunk boundaries; chunkWidths[0] is always 0.
  readonly chunkWidths: number[]
  // Absolute widths at individual grapheme boundary indices.
  readonly points: Map<number, number>
}

interface LineInfo {
  segments?: readonly number[]
  simpleAscii?: boolean
  tabs?: readonly number[]
  readonly widths: Map<string, WidthCache>
}

// Lines shorter than this are cheap to inspect directly and are not cached.
const minCachedLineLength = 1024
const maxEntries = 128
const maxTotalLength = 64_000_000
const maxPoints = 4096
const simpleAscii = /^[\t -~]*$/
const tab = 9

const entries = new Map<string, LineInfo>()
// Approximate cache size: cached line lengths plus cached boundary counts.
const state = { totalLength: 0 }

const getSize = (line: string, info: LineInfo): number => line.length + (info.segments?.length ?? 0)

const isOverBudget = (): boolean => {
  const { totalLength } = state
  return entries.size > 1 && (entries.size > maxEntries || totalLength > maxTotalLength)
}

const evict = (): void => {
  while (isOverBudget()) {
    const [oldest, info] = entries.entries().next().value!
    entries.delete(oldest)
    state.totalLength -= getSize(oldest, info)
  }
}

const getInfo = (line: string): LineInfo | undefined => {
  if (line.length < minCachedLineLength) {
    return undefined
  }
  const existing = entries.get(line)
  if (existing) {
    // Keep recently used lines at the end of the eviction order.
    entries.delete(line)
    entries.set(line, existing)
    return existing
  }
  const info: LineInfo = { widths: new Map() }
  entries.set(line, info)
  state.totalLength += line.length
  evict()
  return info
}

const computeTabs = (line: string): readonly number[] => {
  const tabs: number[] = []
  let index = line.indexOf('\t')
  while (index !== -1) {
    tabs.push(index)
    index = line.indexOf('\t', index + 1)
  }
  return tabs
}

export const isSimpleAscii = (line: string): boolean => {
  const info = getInfo(line)
  if (!info) {
    return simpleAscii.test(line)
  }
  info.simpleAscii ??= simpleAscii.test(line)
  return info.simpleAscii
}

const countTabsBeforeIndex = (tabs: readonly number[], end: number): number => {
  let low = 0
  let high = tabs.length
  while (low < high) {
    const middle = (low + high) >>> 1
    if (tabs[middle] < end) {
      low = middle + 1
    } else {
      high = middle
    }
  }
  return low
}

export const countTabs = (line: string, start: number, end: number): number => {
  if (end <= start) {
    return 0
  }
  const info = getInfo(line)
  if (!info) {
    let count = 0
    const max = Math.min(end, line.length)
    for (let index = Math.max(0, start); index < max; index++) {
      if (line.codePointAt(index) === tab) {
        count++
      }
    }
    return count
  }
  info.tabs ??= computeTabs(line)
  return countTabsBeforeIndex(info.tabs, end) - countTabsBeforeIndex(info.tabs, start)
}

export const hasTabs = (line: string): boolean => {
  const info = getInfo(line)
  if (!info) {
    return line.includes('\t')
  }
  info.tabs ??= computeTabs(line)
  return info.tabs.length > 0
}

export const getSegments = (line: string): readonly number[] | undefined => {
  return entries.get(line)?.segments
}

export const setSegments = (line: string, segments: readonly number[]): void => {
  const info = getInfo(line)
  if (!info) {
    return
  }
  state.totalLength -= getSize(line, info)
  info.segments = segments
  state.totalLength += getSize(line, info)
  evict()
}

export const getWidthCache = (line: string, key: string | undefined): WidthCache => {
  const info = key === undefined ? undefined : getInfo(line)
  if (!info || key === undefined) {
    return { chunkWidths: [0], points: new Map() }
  }
  let widths = info.widths.get(key)
  if (!widths) {
    widths = { chunkWidths: [0], points: new Map() }
    info.widths.set(key, widths)
  }
  if (widths.points.size > maxPoints) {
    widths.points.clear()
  }
  return widths
}

export const clear = (): void => {
  entries.clear()
  state.totalLength = 0
}
