import * as Assert from '../Assert/Assert.ts'
import * as ParseSnippet from '../ParseSnippet/ParseSnippet.ts'

interface TabStopRange {
  readonly endOffset: number
  readonly startOffset: number
}

export interface ExpandedSnippet {
  readonly tabStops: readonly TabStopRange[]
  readonly text: string
}

/**
Returns the text of a snippet and its tab stops in the order in which they are visited:
`$1`, `$2`, ..., and then `$0`. Without `$0`, the end of the snippet is the last stop.
*/
export const expandSnippet = (snippet: string): ExpandedSnippet => {
  Assert.string(snippet)
  const { tabStops, text } = ParseSnippet.parseSnippet(snippet)
  const numberedStops = tabStops.filter((stop) => stop.index > 0).toSorted((a, b) => a.index - b.index)
  const finalStop = tabStops.find((stop) => stop.index === 0)
  const ordered: TabStopRange[] = [...numberedStops, ...(finalStop ? [finalStop] : [])].map(({ endOffset, startOffset }) => ({
    endOffset,
    startOffset,
  }))
  const last = ordered.at(-1)
  if (last && !finalStop && last.startOffset !== text.length) {
    ordered.push({ endOffset: text.length, startOffset: text.length })
  }
  return { tabStops: ordered, text }
}
