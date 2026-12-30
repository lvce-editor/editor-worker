import { expect, test } from '@jest/globals'
import { queueWidgetCommands } from '../src/parts/QueueWidgetCommands/QueueWidgetCommands.ts'

test('uses the new commands when nothing is pending', () => {
  const commands = [['Viewlet.setCss', 1, 'a']]
  expect(queueWidgetCommands({ commands: [], uid: 1 }, commands)).toStrictEqual({ commands, uid: 1 })
})

test('supports a state without commands', () => {
  const commands = [['Viewlet.setCss', 1, 'a']]
  const state: { readonly commands?: readonly any[]; readonly uid: number } = { uid: 1 }
  expect(queueWidgetCommands(state, commands)).toStrictEqual({ commands, uid: 1 })
})

test('keeps pending commands before the new commands', () => {
  const pending = ['Viewlet.setCss', 1, 'a']
  const next = ['Viewlet.setPatches', 1, []]
  expect(queueWidgetCommands({ commands: [pending], uid: 1 }, [next])).toStrictEqual({ commands: [pending, next], uid: 1 })
})

test('keeps pending commands when there are no new commands', () => {
  const pending = ['Viewlet.setCss', 1, 'a']
  expect(queueWidgetCommands({ commands: [pending], uid: 1 }, [])).toStrictEqual({ commands: [pending], uid: 1 })
})

test('moves pending commands so that a render before the commit does not send them twice', () => {
  const state = { commands: [['Viewlet.setCss', 1, 'a']], uid: 1 }
  queueWidgetCommands(state, [])
  expect(state.commands).toStrictEqual([])
})
