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
// Code lens refresh and disabled-extension e2e fixture: baseline 1,209,516; candidate PR CI 1,213,892 (local 1,212,664) bytes (+4,376 bytes, +0.36%). Keep ~1,100 bytes of headroom.
export const threshold = 1_215_000

export const workerPath = join(root, '.tmp/dist/dist/editorWorkerMain.js')

export const minifiedWorkerPath = join(root, '.tmp/dist/dist/editorWorkerMain.min.js')

export const playwrightPath = import.meta.resolve('playwright')
