/// <reference lib="dom" />
import assert from 'node:assert/strict'
import { fork } from 'node:child_process'
import { once } from 'node:events'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { root } from './root.ts'

// Synthetic clicks and key events neither move DOM focus nor trigger the native
// select-all, so this regression needs real browser input.
const port = 3016
const server = fork(join(root, 'packages/server/src/server.js'), [], {
  env: { ...process.env, ONLY_EXTENSION: join(root, 'packages/e2e'), PORT: String(port), TEST_PATH: join(root, 'packages/e2e') },
  stdio: ['ignore', 'inherit', 'inherit', 'ipc'],
})
let browser: Awaited<ReturnType<typeof chromium.launch>> | undefined
try {
  await Promise.race([
    once(server, 'message'),
    (async (): Promise<never> => {
      await once(server, 'exit')
      throw new Error('Find widget test server exited before readiness')
    })(),
  ])
  browser = await chromium.launch({ headless: true })
  const page = await browser.newPage()
  page.setDefaultTimeout(10_000)
  await page.goto(`http://localhost:${port}/tests/_all.html?filter=editor.paste-text-single-line`)
  await page.locator('.TestResults').waitFor({ state: 'attached' })
  const results = JSON.parse((await page.locator('.TestResults').textContent()) || '[]')
  assert.equal(results.length, 1)
  assert.equal(results[0].status, 'pass', results[0].error)
  await page.locator('#TestOverlay').evaluate((element) => element.remove())

  const worker = page.workers().find((worker) => worker.url().includes('/renderer-worker/'))
  assert.ok(worker, 'Renderer worker must be running')
  const entry = worker.url().replace('/renderer-worker/dist/rendererWorkerMain.js', '/renderer-process/dist/rendererProcessMain.js')
  const getEditorSelection = (): Promise<readonly number[]> =>
    page.evaluate(async (entry) => {
      const renderer = await import(entry)
      const selections = await renderer.executeCommand('GetActiveEditor.getSelections')
      return Object.values(selections as Record<string, number>)
    }, entry)
  // The focus context is published asynchronously after the DOM focus changed.
  const settle = (): Promise<void> => page.waitForTimeout(300)

  const text = 'abc'
  const all = [0, 0, 0, text.length]
  const editorInput = page.locator('.EditorInput textarea')
  const editorRow = page.locator('.EditorRow').first()
  const findInput = page.locator('.FindWidget [name="search-value"]')
  const replaceInput = page.locator('.FindWidget [name="replace-value"]')

  const waitForFocus = async (locator: typeof findInput): Promise<void> => {
    const element = await locator.elementHandle()
    await page.waitForFunction((element) => document.activeElement === element, element)
    await settle()
  }
  const clickEditor = async (): Promise<readonly number[]> => {
    await editorRow.click({ position: { x: 1, y: 5 } })
    await waitForFocus(editorInput)
    const selection = await getEditorSelection()
    assert.notDeepEqual(selection, all)
    return selection
  }
  const checkSelectAll = async (locator: typeof findInput, value: string, selection: readonly number[], scenario: string): Promise<void> => {
    await page.keyboard.press('ControlOrMeta+a')
    await settle()
    const actual = await locator.evaluate((element) => {
      const { selectionEnd, selectionStart, value } = element as HTMLTextAreaElement
      return { focused: document.activeElement === element, selectionEnd, selectionStart, value }
    })
    assert.deepEqual(actual, { focused: true, selectionEnd: value.length, selectionStart: 0, value }, scenario)
    assert.deepEqual(await getEditorSelection(), selection, `${scenario}: editor selection must not change`)
  }

  let selection = await clickEditor()
  await page.keyboard.press('ControlOrMeta+f')
  await waitForFocus(findInput)
  await page.keyboard.type('query')
  await settle()
  await checkSelectAll(findInput, 'query', selection, 'after opening the find widget')

  selection = await clickEditor()
  await findInput.click()
  await waitForFocus(findInput)
  const caret = await findInput.evaluate((element) => (element as HTMLTextAreaElement).selectionStart)
  await settle()
  assert.equal(await findInput.evaluate((element) => (element as HTMLTextAreaElement).selectionStart), caret)
  await checkSelectAll(findInput, 'query', selection, 'after clicking the editor and the find input')

  // Expanding is only setup. Unlike a pointer click, element.click() does not also
  // send a concurrent focus command to the widget.
  await page.locator('.FindWidget [name="ToggleReplace"]').evaluate((element) => (element as HTMLElement).click())
  await replaceInput.click()
  await waitForFocus(replaceInput)
  await page.keyboard.type('other')
  await settle()
  selection = await clickEditor()
  await replaceInput.click()
  await waitForFocus(replaceInput)
  await checkSelectAll(replaceInput, 'other', selection, 'after clicking the editor and the replace input')

  await clickEditor()
  await page.keyboard.press('ControlOrMeta+a')
  await settle()
  assert.deepEqual(await getEditorSelection(), all, 'ctrl+a must select all text while the editor is focused')

  await findInput.click()
  await waitForFocus(findInput)
  await page.keyboard.press('Escape')
  await page.locator('.FindWidget').waitFor({ state: 'detached' })
  process.stdout.write('Native find widget select all passed\n')
} finally {
  await browser?.close()
  if (server.exitCode === null) {
    const exited = once(server, 'exit')
    server.kill()
    await exited
  }
}
