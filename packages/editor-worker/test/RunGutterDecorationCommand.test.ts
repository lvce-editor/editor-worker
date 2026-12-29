import { expect, test } from '@jest/globals'
import { ExtensionManagementWorker } from '@lvce-editor/rpc-registry'
import { runGutterDecorationCommand } from '../src/parts/RunGutterDecorationCommand/RunGutterDecorationCommand.ts'

const createState = (gutterDecorations: readonly any[]): any => ({
  gutterDecorations,
  selections: [0, 0, 0, 0],
})

test('runs the command of the clicked gutter button with its arguments', async () => {
  const invocations: unknown[] = []
  using _rpc = ExtensionManagementWorker.registerMockRpc({
    'Extensions.executeCommand': (...args: readonly unknown[]) => {
      invocations.push(args)
    },
  })
  const state = createState([
    { rowIndex: 0, type: 'added' },
    { args: ['build', '/workspace/app'], commandId: 'npmScripts.run', label: 'Run build', rowIndex: 4, type: 'command' },
    { commandId: 'npmScripts.run', label: 'Run test', rowIndex: 4, type: 'command' },
  ])

  await expect(runGutterDecorationCommand(state, '4', '0')).resolves.toBe(state)
  expect(invocations).toStrictEqual([['npmScripts.run', 'build', '/workspace/app']])
})

test('selects the command by its index among the commands of the same row', async () => {
  const invocations: unknown[] = []
  using _rpc = ExtensionManagementWorker.registerMockRpc({
    'Extensions.executeCommand': (...args: readonly unknown[]) => {
      invocations.push(args)
    },
  })
  const state = createState([
    { commandId: 'other.run', label: 'Run other', rowIndex: 1, type: 'command' },
    { commandId: 'npmScripts.run', label: 'Run test', rowIndex: 4, type: 'command' },
  ])

  await runGutterDecorationCommand(state, '4', '0')
  expect(invocations).toStrictEqual([['npmScripts.run']])
})

test('does nothing when the button no longer matches a command decoration', async () => {
  const invocations: unknown[] = []
  using _rpc = ExtensionManagementWorker.registerMockRpc({
    'Extensions.executeCommand': (...args: readonly unknown[]) => {
      invocations.push(args)
    },
  })
  const state = createState([{ commandId: 'npmScripts.run', label: 'Run test', rowIndex: 4, type: 'command' }])

  await expect(runGutterDecorationCommand(state, '4', '1')).resolves.toBe(state)
  await expect(runGutterDecorationCommand(state, '9', '0')).resolves.toBe(state)
  await expect(runGutterDecorationCommand(state, 'x', 'y')).resolves.toBe(state)
  expect(invocations).toStrictEqual([])
})
