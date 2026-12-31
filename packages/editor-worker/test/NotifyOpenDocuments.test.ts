import type { DisposableMockRpc } from '@lvce-editor/rpc-registry'
import { afterEach, beforeEach, expect, test } from '@jest/globals'
import { ExtensionManagementWorker } from '@lvce-editor/rpc-registry'
import type { EditorState } from '../src/parts/State/State.ts'
import { createEditor2 } from '../src/parts/CreateEditor2/CreateEditor2.ts'
import * as EditorStates from '../src/parts/EditorStates/EditorStates.ts'
import * as NotifyOpenDocuments from '../src/parts/NotifyOpenDocuments/NotifyOpenDocuments.ts'

const method = 'Extensions.handleOpenDocumentsChanged'
const packageJson = 'file:///workspace/package.json'
const state: { error: Error | undefined; rpc: DisposableMockRpc | undefined; taken: number } = {
  error: undefined,
  rpc: undefined,
  taken: 0,
}

const settle = async (): Promise<void> => {
  await Promise.resolve()
  await Promise.resolve()
}

const takeInvocations = (): readonly unknown[] => {
  const invocations = state.rpc!.invocations.slice(state.taken)
  state.taken += invocations.length
  return invocations
}

const update = (id: number, change: Partial<EditorState>): void => {
  const { newState, oldState } = EditorStates.get(id)
  EditorStates.set(id, oldState, { ...newState, ...change })
}

const open = (id: number, applicationId?: string): void => {
  createEditor2(id, packageJson, 0, 0, 100, 100, 1, '', undefined, undefined, undefined, applicationId)
  update(id, { initial: false, languageId: 'json' })
}

beforeEach(() => {
  state.taken = 0
  state.error = undefined
  const respond = (): void => {
    if (state.error) {
      throw state.error
    }
  }
  state.rpc = ExtensionManagementWorker.registerMockRpc({
    'Extensions.handleOpenDocumentsChanged': respond,
    'Extensions.invokeForApplication': respond,
  })
  NotifyOpenDocuments.initialize()
})

afterEach(async () => {
  for (const key of EditorStates.getKeys()) {
    EditorStates.dispose(Number(key))
  }
  await settle()
  EditorStates.setDocumentsListener(undefined)
  state.rpc?.[Symbol.dispose]()
})

test('reports a document once its language is known, and again when it is closed', async () => {
  createEditor2(1, packageJson, 0, 0, 100, 100, 1, '')
  await settle()
  expect(takeInvocations()).toStrictEqual([])
  update(1, { languageId: 'json' })
  await settle()
  expect(takeInvocations()).toStrictEqual([[method, [{ languageId: 'json', uri: packageJson }]]])
  EditorStates.dispose(1)
  await settle()
  expect(takeInvocations()).toStrictEqual([[method, []]])
})

test('does not report edits', async () => {
  open(1)
  await settle()
  takeInvocations()
  update(1, { lines: ['{}'], modified: true })
  await settle()
  expect(takeInvocations()).toStrictEqual([])
})

test('reports the same file for each of its editors', async () => {
  open(1)
  open(2)
  await settle()
  const document = { languageId: 'json', uri: packageJson }
  expect(takeInvocations()).toStrictEqual([[method, [document, document]]])
  EditorStates.dispose(1)
  await settle()
  expect(takeInvocations()).toStrictEqual([[method, [document]]])
})

test('replacing a file in the same task is not reported as closed', async () => {
  open(1)
  await settle()
  takeInvocations()
  EditorStates.dispose(1)
  open(2)
  await settle()
  expect(takeInvocations()).toStrictEqual([])
})

test('reports language and uri changes', async () => {
  open(1)
  await settle()
  takeInvocations()
  update(1, { languageId: 'plaintext' })
  await settle()
  expect(takeInvocations()).toStrictEqual([[method, [{ languageId: 'plaintext', uri: packageJson }]]])
  update(1, { uri: 'file:///workspace/renamed.json' })
  await settle()
  expect(takeInvocations()).toStrictEqual([[method, [{ languageId: 'plaintext', uri: 'file:///workspace/renamed.json' }]]])
})

test('reports each application separately', async () => {
  open(1)
  open(2, 'app')
  await settle()
  const documents = [{ languageId: 'json', uri: packageJson }]
  expect(takeInvocations()).toStrictEqual([
    [method, documents],
    ['Extensions.invokeForApplication', 'app', method, documents],
  ])
  EditorStates.dispose(2)
  await settle()
  expect(takeInvocations()).toStrictEqual([['Extensions.invokeForApplication', 'app', method, []]])
})

test('ignores extension management workers without support', async () => {
  state.error = new Error(`command ${method} not found`)
  open(1)
  await settle()
  EditorStates.dispose(1)
  await settle()
  expect(takeInvocations()).toHaveLength(2)
})

test('embedded editors do not report their documents', async () => {
  EditorStates.setDocumentsListener(undefined)
  open(1)
  await settle()
  expect(takeInvocations()).toStrictEqual([])
})
