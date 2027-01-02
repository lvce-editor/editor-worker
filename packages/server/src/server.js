import { fileURLToPath } from 'node:url'

process.argv.push('--link', fileURLToPath(new URL('../../../.tmp/dist', import.meta.url)))
process.argv.push('--link', fileURLToPath(new URL('../../../node_modules/@lvce-editor/test-worker-runtime', import.meta.url)))

await import('@lvce-editor/server/bin/server.js')
