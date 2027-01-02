import { join } from 'node:path'
import { root } from './root.ts'

// Registering Editor.unindent adds 384 bytes; retain 1,000 bytes of measured headroom.
// Optional syntax cache metadata adds 8,060 bytes over the startup baseline.
// Application-scoped conditional edits: baseline 1,180,880; candidate 1,181,724 (+844 bytes).
// Keep 1,000 bytes of headroom for the candidate.
// Code Lens: 1,181,728 -> 1,184,312 bytes (+0.22%).
// Tab completion acceptance: 1,184,312 -> 1,187,376 bytes (+0.26%).
// Large JSON highlighting: 1,187,376 -> 1,189,204 bytes (+0.15%).
// Linked editing ranges: 1,189,204 -> 1,193,124 bytes (+0.33%).
// Folding range providers with fold all and unfold all: 1,193,124 -> 1,195,940 bytes (+0.24%).
// Document highlights: 1,195,940 -> 1,201,524 bytes (+0.47%).
// Document links: 1,201,524 -> 1,205,440 bytes (+0.33%).
// Typed registry calls: Linux PR CI 1,206,316 -> 1,207,320 bytes (+0.08%).
// Source control ignored diagnostics: Linux PR CI 1,206,380 -> 1,209,516 bytes (+0.26%).
// Code lens styling (indentation, separators, muted UI font): Linux PR CI 1,209,516 -> 1,210,924 bytes (+0.12%); keep 1,000 bytes of headroom.
// Code lens refresh and disabled-extension e2e fixture (merged with code lens styling): baseline 1,210,924; candidate 1,213,892 bytes (+2,968 bytes, +0.25%). Keep ~1,100 bytes of headroom.
// Toggle Breadcrumbs quick pick command: baseline 1,214,724; candidate 1,215,724 bytes (+1,000 bytes, +0.08%). Keep ~1,300 bytes of headroom.
// Editor: Inspect Tokens command: baseline 1,216,264; candidate 1,217,840 bytes (+1,576 bytes, +0.13%). Minified: 1,167,772 -> 1,169,348 (+1,576). Keep ~1,160 bytes of headroom.
// Fast horizontal scrolling of long rows (line cache, chunked measurement): Linux PR CI baseline 1,218,516; candidate 1,224,044 bytes (+5,528 bytes, +0.45%). Keep ~1,450 bytes of headroom.
// Word wrap: baseline 1,227,168; candidate 1,238,528 bytes (+11,360 bytes, +0.93%). Keep ~1,270 bytes of headroom.
// Light bulb requests outside the editor queue: Linux PR CI baseline 1,238,528; candidate 1,240,308 bytes (+1,780 bytes, +0.14%). Keep ~1,190 bytes of headroom.
// Gutter command buttons (command decorations, run in the editor gutter): baseline 1,240,352 (origin/main); candidate 1,244,184 bytes (Linux PR CI, +3,832 bytes, +0.31%). Keep ~1,216 bytes of headroom.
// Detect indentation from file content: baseline 1,245,016 bytes (origin/main 9bd38638); candidate 1,246,184 bytes (local), 1,246,212 bytes (PR CI, +1,196 bytes, +0.1%). Keep ~788 bytes of headroom.
// Completion word start x (Editor.getCursorXAtColumn): baseline 1,246,212 bytes (origin/main d9bbefd0, PR CI); candidate 1,247,016 bytes (Linux PR CI, +804 bytes, +0.06%). Keep ~984 bytes of headroom.
// Rendered markdown hover text (GetRenderedMarkdownText, measured from the rendered DOM instead of the markdown source): baseline 1,247,016 bytes (origin/main c7be1c61, Linux PR CI); candidate 1,249,372 bytes (Linux PR CI, +2,356 bytes, +0.19%). Limit 1,248,000 -> 1,250,600; keep ~1,228 bytes of headroom.
// Hover documentation code block highlighting (HighlightMarkdownCodeBlocks): baseline 1,249,372 bytes (origin/main 0fdc4207, local and PR CI); candidate 1,252,360 bytes (PR CI, +2,988 bytes, +0.24%). Limit 1,250,600 -> 1,253,400; keep ~1,040 bytes of headroom.
// Hover width follows its content (GetHoverInfo, short hovers no longer 600px): baseline 1,252,880 bytes (origin/main 8180f6f1, Linux CI); candidate 1,253,844 bytes (Linux PR CI, +964 bytes, +0.08%). Limit 1,253,400 -> 1,254,800; keep ~956 bytes of headroom.
// Reporting open documents and keeping unchanged code lenses: baseline 1,253,844 bytes (origin/main 559f6b54, Linux PR CI); candidate 1,256,536 bytes (Linux PR CI, +2,692 bytes, +0.21%). Limit 1,254,800 -> 1,257,500; keep ~964 bytes of headroom.
// Hovers of several extensions (GetHovers, additionalSections in GetHoverInfo and GetHoverVirtualDom): baseline 1,262,272 bytes (origin/main df66f0bd, local); candidate 1,264,780 bytes (local, +2,508 bytes, +0.20%). Limit 1,263,000 -> 1,265,700; keep ~920 bytes of headroom.
// Batched editor preference reads (getEditorPreferences, one Preferences.getMany request) and the codeLensDelay key: baseline 1,264,780 bytes (origin/main 5c84b9af, local); candidate 1,266,268 bytes (local, +1,488 bytes, +0.12%). Limit 1,265,700 -> 1,267,200; keep ~932 bytes of headroom.
// Document versions and text commits (EditorDocuments, GetReplacementChanges): baseline 1,266,268 bytes (origin/main 1edad1a0, local); candidate 1,268,660 bytes (local, +2,392 bytes, +0.19%). Limit 1,267,200 -> 1,269,600; keep ~940 bytes of headroom.
export const threshold = 1_269_600

export const workerPath = join(root, '.tmp/dist/dist/editorWorkerMain.js')

export const minifiedWorkerPath = join(root, '.tmp/dist/dist/editorWorkerMain.min.js')

export const playwrightPath = import.meta.resolve('playwright')
