import { beforeEach, expect, jest, test } from '@jest/globals'
import type { EditorState } from '../src/parts/State/State.ts'

const invoke = jest.fn<(...args: readonly unknown[]) => Promise<unknown>>()
jest.unstable_mockModule('@lvce-editor/rpc-registry', () => ({ RendererWorker: { invoke } }))
const Events = await import('../src/parts/DirectEditorEvents/DirectEditorEvents.ts')
const Editors = await import('../src/parts/EditorStates/EditorStates.ts')
const RenderGeneration = await import('../src/parts/RenderGeneration/RenderGeneration.ts')

beforeEach(() => {
  jest.clearAllMocks()
  invoke.mockResolvedValue(undefined)
  const editor = { lifecycle: { disposed: false }, uid: 101 } as EditorState
  Editors.set(101, editor, editor)
})

test('executes input in the editor worker before requesting a foreground render', async () => {
  const order: string[] = []
  const input = jest.fn(async (..._args: readonly unknown[]) => {
    order.push('input')
    const { newState, oldState } = Editors.get(101)
    Editors.set(101, oldState, { ...newState, lines: ['a'] })
  })
  invoke.mockImplementation(async () => {
    order.push('render')
  })
  const events = Events.createCommandMap({ 'Editor.handleBeforeInput': input })
  await events['Viewlet.executeViewletCommand'](101, 'handleBeforeInput', 'insertText', 'a')
  expect(input).toHaveBeenCalledWith(101, 'insertText', 'a')
  expect(invoke).toHaveBeenCalledWith('Viewlet.requestRender', 101, false)
  expect(order).toStrictEqual(['input', 'render'])
})

test('retains widget namespaces', async () => {
  const input = jest.fn(async (..._args: readonly unknown[]) => {})
  const events = Events.createCommandMap({ 'FindWidget.handleInput': input })
  await events['Viewlet.executeViewletCommand'](101, 'FindWidget.handleInput', 'abc')
  expect(input).toHaveBeenCalledWith(101, 'abc')
})

test('preserves renderer-owned focus effects', async () => {
  const focus = jest.fn(async () => {})
  const events = Events.createCommandMap({ 'Editor.handleFocus': focus })
  await events['Viewlet.executeViewletCommand'](101, 'handleFocus')
  expect(focus).not.toHaveBeenCalled()
  expect(invoke).toHaveBeenCalledWith('Viewlet.executeViewletCommand', 101, 'handleFocus')
})

test('preserves renderer-owned pointer focus effects', async () => {
  const mouseDown = jest.fn(async () => {})
  const events = Events.createCommandMap({ 'Editor.handleMouseDown': mouseDown })
  await events['Viewlet.executeViewletCommand'](101, 'handleMouseDown', 0, false, false, 40, 80, 1, false)
  expect(mouseDown).not.toHaveBeenCalled()
  expect(invoke).toHaveBeenCalledWith('Viewlet.executeViewletCommand', 101, 'handleMouseDown', 0, false, false, 40, 80, 1, false)
})

test('rejects unknown commands and propagates worker errors without requesting a render', async () => {
  const events = Events.createCommandMap({
    'Editor.type': async () => {
      throw new Error('input failed')
    },
  })
  await expect(events['Viewlet.executeViewletCommand'](101, 'missing')).rejects.toThrow('Editor event command not found')
  await expect(events['Viewlet.executeViewletCommand'](101, 'type')).rejects.toThrow('input failed')
  expect(invoke).not.toHaveBeenCalled()
})

test('ignores disposed editors and commands finishing after recreation', async () => {
  const events = Events.createCommandMap({
    'Editor.type': async () => {
      const replacement = { lifecycle: { disposed: false }, uid: 101 } as EditorState
      Editors.set(101, replacement, replacement)
    },
  })
  await events['Viewlet.executeViewletCommand'](101, 'type')
  expect(invoke).not.toHaveBeenCalled()
  Editors.dispose(101)
  await events['Viewlet.executeViewletCommand'](101, 'type')
  expect(invoke).not.toHaveBeenCalled()
})

test('does not let a delayed blur render steal the next editor focus', async () => {
  const blur = jest.fn(async (..._args: readonly unknown[]) => {
    const { newState, oldState } = Editors.get(101)
    Editors.set(101, oldState, { ...newState, focused: false })
  })
  const events = Events.createCommandMap({ 'Editor.handleBlur': blur })
  await events['Viewlet.executeViewletCommand'](101, 'handleBlur')
  expect(blur).toHaveBeenCalledWith(101)
  expect(invoke).toHaveBeenCalledWith('Viewlet.requestRender', 101, true)
})

test('does not request a render when an event leaves a fully rendered editor unchanged', async () => {
  const keyUp = jest.fn(async (..._args: readonly unknown[]) => {})
  const events = Events.createCommandMap({ 'Editor.handleKeyUp': keyUp })
  await events['Viewlet.executeViewletCommand'](101, 'handleKeyUp', 'a')
  expect(keyUp).toHaveBeenCalledWith(101, 'a')
  expect(invoke).not.toHaveBeenCalled()
})

test('still requests a render for an unchanged event while another change is not rendered yet', async () => {
  const rendered = Editors.get(101).newState
  Editors.set(101, rendered, { ...rendered, lines: ['pending'] })
  const keyUp = jest.fn(async (..._args: readonly unknown[]) => {})
  const events = Events.createCommandMap({ 'Editor.handleKeyUp': keyUp })
  await events['Viewlet.executeViewletCommand'](101, 'handleKeyUp', 'a')
  expect(invoke).toHaveBeenCalledWith('Viewlet.requestRender', 101, false)
})

test('an unchanged event waits for an earlier render that has not run yet instead of requesting another', async () => {
  const rendered = Editors.get(101).newState
  const order: string[] = []
  const { promise: renderDone, resolve: finishRender } = Promise.withResolvers<undefined>()
  const { promise: renderRequested, resolve: markRequested } = Promise.withResolvers<undefined>()
  invoke.mockImplementationOnce(async () => {
    markRequested(undefined)
    await renderDone
    order.push('render')
  })
  const input = jest.fn(async (..._args: readonly unknown[]) => {
    Editors.set(101, rendered, { ...rendered, lines: ['a'] })
  })
  const keyUp = jest.fn(async (..._args: readonly unknown[]) => {})
  const events = Events.createCommandMap({ 'Editor.handleBeforeInput': input, 'Editor.handleKeyUp': keyUp })
  const inputDone = events['Viewlet.executeViewletCommand'](101, 'handleBeforeInput', 'insertText', 'a')
  await renderRequested
  const keyUpDone = (async () => {
    await events['Viewlet.executeViewletCommand'](101, 'handleKeyUp', 'a')
    order.push('keyUp')
  })()
  finishRender(undefined)
  await Promise.all([inputDone, keyUpDone])
  expect(keyUp).toHaveBeenCalledWith(101, 'a')
  expect(invoke).toHaveBeenCalledTimes(1)
  expect(order).toStrictEqual(['render', 'keyUp'])
})

test('an unchanged event requests a render when the earlier render already ran before newer state arrived', async () => {
  const rendered = Editors.get(101).newState
  const { promise: renderDone, resolve: finishRender } = Promise.withResolvers<undefined>()
  const { promise: renderRequested, resolve: markRequested } = Promise.withResolvers<undefined>()
  invoke.mockImplementationOnce(async () => {
    markRequested(undefined)
    await renderDone
  })
  const input = jest.fn(async (..._args: readonly unknown[]) => {
    Editors.set(101, rendered, { ...rendered, lines: ['a'] })
  })
  const keyUp = jest.fn(async (..._args: readonly unknown[]) => {})
  const events = Events.createCommandMap({ 'Editor.handleBeforeInput': input, 'Editor.handleKeyUp': keyUp })
  const inputDone = events['Viewlet.executeViewletCommand'](101, 'handleBeforeInput', 'insertText', 'a')
  await renderRequested
  // The earlier render has run, then another worker stages state without rendering it.
  const renderedInput = Editors.get(101).newState
  Editors.set(101, renderedInput, renderedInput)
  RenderGeneration.increment(renderedInput.lifecycle)
  Editors.set(101, renderedInput, { ...renderedInput, lines: ['from find widget'] })
  await events['Viewlet.executeViewletCommand'](101, 'handleKeyUp', 'a')
  expect(invoke).toHaveBeenCalledTimes(2)
  expect(invoke).toHaveBeenLastCalledWith('Viewlet.requestRender', 101, false)
  finishRender(undefined)
  await inputDone
})

test('rapid input waits for an earlier render that has not run yet instead of requesting one per keystroke', async () => {
  const rendered = Editors.get(101).newState
  const { promise: renderDone, resolve: finishRender } = Promise.withResolvers<undefined>()
  const { promise: renderRequested, resolve: markRequested } = Promise.withResolvers<undefined>()
  invoke.mockImplementationOnce(async () => {
    markRequested(undefined)
    await renderDone
  })
  const input = jest.fn(async (_uid: unknown, _inputType: unknown, data: unknown) => {
    const { newState, oldState } = Editors.get(101)
    Editors.set(101, oldState, { ...newState, lines: [`${newState.lines?.[0] ?? ''}${data}`] })
  })
  const events = Events.createCommandMap({ 'Editor.handleBeforeInput': input })
  const first = events['Viewlet.executeViewletCommand'](101, 'handleBeforeInput', 'insertText', 'a')
  await renderRequested
  const second = events['Viewlet.executeViewletCommand'](101, 'handleBeforeInput', 'insertText', 'b')
  const third = events['Viewlet.executeViewletCommand'](101, 'handleBeforeInput', 'insertText', 'c')
  finishRender(undefined)
  await Promise.all([first, second, third])
  expect(Editors.get(101).newState.lines).toStrictEqual(['abc'])
  expect(Editors.get(101).oldState).toBe(rendered)
  expect(invoke).toHaveBeenCalledTimes(1)
})

test('input after the earlier render ran requests a new render', async () => {
  const rendered = Editors.get(101).newState
  const { promise: renderDone, resolve: finishRender } = Promise.withResolvers<undefined>()
  const { promise: renderRequested, resolve: markRequested } = Promise.withResolvers<undefined>()
  invoke.mockImplementationOnce(async () => {
    // The render runs asynchronously, before its frame is committed.
    await Promise.resolve()
    const { newState } = Editors.get(101)
    Editors.set(101, newState, newState)
    RenderGeneration.increment(newState.lifecycle)
    markRequested(undefined)
    await renderDone
  })
  const input = jest.fn(async (..._args: readonly unknown[]) => {
    const { newState, oldState } = Editors.get(101)
    Editors.set(101, oldState, { ...newState, lines: [...(newState.lines ?? []), 'x'] })
  })
  const events = Events.createCommandMap({ 'Editor.handleBeforeInput': input })
  const first = events['Viewlet.executeViewletCommand'](101, 'handleBeforeInput', 'insertText', 'a')
  await renderRequested
  expect(Editors.get(101).oldState).not.toBe(rendered)
  const second = events['Viewlet.executeViewletCommand'](101, 'handleBeforeInput', 'insertText', 'b')
  await second
  expect(invoke).toHaveBeenCalledTimes(2)
  finishRender(undefined)
  await first
})

test('rapid input is covered even when edits replace the previous state baseline', async () => {
  const { promise: renderDone, resolve: finishRender } = Promise.withResolvers<undefined>()
  const { promise: renderRequested, resolve: markRequested } = Promise.withResolvers<undefined>()
  invoke.mockImplementationOnce(async () => {
    markRequested(undefined)
    await renderDone
  })
  const input = jest.fn(async (..._args: readonly unknown[]) => {
    // Applying an edit stores the pre-edit state as the previous state.
    const { newState } = Editors.get(101)
    Editors.set(101, newState, { ...newState, lines: [...(newState.lines ?? []), 'x'] })
  })
  const events = Events.createCommandMap({ 'Editor.handleBeforeInput': input })
  const first = events['Viewlet.executeViewletCommand'](101, 'handleBeforeInput', 'insertText', 'a')
  await renderRequested
  const second = events['Viewlet.executeViewletCommand'](101, 'handleBeforeInput', 'insertText', 'b')
  finishRender(undefined)
  await Promise.all([first, second])
  expect(invoke).toHaveBeenCalledTimes(1)
})
