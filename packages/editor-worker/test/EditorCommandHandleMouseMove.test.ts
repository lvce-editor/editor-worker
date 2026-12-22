import { afterEach, expect, jest, test } from '@jest/globals'
import { WidgetId } from '@lvce-editor/constants'
import { ExtensionManagementWorker, RendererWorker } from '@lvce-editor/rpc-registry'
import * as DecorationType from '../src/parts/DecorationType/DecorationType.ts'
import * as Editors from '../src/parts/EditorStates/EditorStates.ts'

const showHover = jest.fn(async (editor: any, _position: any) => ({
  ...editor,
  widgets: [{ id: 'hover' }],
}))

jest.unstable_mockModule('../src/parts/EditorCommand/EditorCommandShowHover.ts', () => ({
  showHover,
}))

const EditorCommandHandleMouseMove = await import('../src/parts/EditorCommand/EditorCommandHandleMouseMove.ts')

const editor = {
  charWidth: 10,
  decorations: [],
  deltaX: 0,
  deltaY: 0,
  fontFamily: 'monospace',
  fontSize: 14,
  fontWeight: 400,
  hoverEnabled: false,
  isMonospaceFont: true,
  letterSpacing: 0,
  lines: ['target'],
  rowHeight: 20,
  tabSize: 2,
  uid: 1,
  widgets: [],
  x: 0,
  y: 0,
}

afterEach(() => {
  jest.useRealTimers()
  showHover.mockClear()
  Editors.dispose(editor.uid)
})

test('handleMouseMove - uses definition hover when Alt is pressed', async () => {
  using _mockRpc = ExtensionManagementWorker.registerMockRpc({
    'Extensions.executeLanguageProvider': async () => ({
      found: true,
      result: {
        endOffset: 6,
        startOffset: 0,
        uri: 'file:///definition.xyz',
      },
    }),
  })

  const result = await EditorCommandHandleMouseMove.handleMouseMove(editor, 0, 10, true)

  expect(result.decorations).toStrictEqual([0, 6, DecorationType.DefinitionLink, 0])
})

test('handleMouseMove - clears the definition link when Alt is not pressed', async () => {
  const editorWithDefinitionLink = {
    ...editor,
    decorations: [0, 6, DecorationType.DefinitionLink, 0],
  }

  const result = await EditorCommandHandleMouseMove.handleMouseMove(editorWithDefinitionLink, 0, 10, false)

  expect(result.decorations).toStrictEqual([])
})

test('handleMouseMove - opens hover at the mouse position after the hover delay', async () => {
  jest.useFakeTimers()
  const editorWithHover = {
    ...editor,
    hoverEnabled: true,
  }
  Editors.set(editor.uid, editorWithHover as any, editorWithHover as any)
  using _mockRpc = RendererWorker.registerMockRpc({
    'Editor.renderPending': jest.fn(),
  })

  await EditorCommandHandleMouseMove.handleMouseMove(editorWithHover, 25, 10, false)
  await jest.advanceTimersByTimeAsync(199)

  expect(showHover).not.toHaveBeenCalled()

  await jest.advanceTimersByTimeAsync(1)

  expect(showHover).toHaveBeenCalledWith(
    editorWithHover,
    expect.objectContaining({
      columnIndex: expect.any(Number),
      rowIndex: 0,
    }),
  )
  expect(Editors.get(editor.uid).newState.widgets).toStrictEqual([{ id: 'hover' }])
})

test('handleMouseMove - does not open automatic hover when disabled', async () => {
  jest.useFakeTimers()

  await EditorCommandHandleMouseMove.handleMouseMove(editor, 25, 10, false)
  await jest.advanceTimersByTimeAsync(500)

  expect(showHover).not.toHaveBeenCalled()
})

test('handleMouseMove - uses the configured hover delay', async () => {
  jest.useFakeTimers()
  const editorWithHover = {
    ...editor,
    hoverDelay: 50,
    hoverEnabled: true,
  }
  Editors.set(editor.uid, editorWithHover as any, editorWithHover as any)
  using _mockRpc = RendererWorker.registerMockRpc({
    'Editor.renderPending': jest.fn(),
  })

  await EditorCommandHandleMouseMove.handleMouseMove(editorWithHover, 25, 10, false)
  await jest.advanceTimersByTimeAsync(49)
  expect(showHover).not.toHaveBeenCalled()

  await jest.advanceTimersByTimeAsync(1)
  expect(showHover).toHaveBeenCalledTimes(1)
})

test('handleMouseMove - ignores a slow hover result after the pointer moves', async () => {
  jest.useFakeTimers()
  const editorWithHover = {
    ...editor,
    hoverDelay: 10,
    hoverEnabled: true,
  }
  Editors.set(editor.uid, editorWithHover as any, editorWithHover as any)
  using _mockRpc = RendererWorker.registerMockRpc({
    'Editor.renderPending': jest.fn(),
  })
  let resolveSlowHover: ((editor: any) => void) | undefined
  const slowHover = Promise.withResolvers<any>()
  showHover.mockImplementationOnce(() => {
    resolveSlowHover = slowHover.resolve
    return slowHover.promise
  })
  showHover.mockImplementationOnce(async (latestEditor: any) => ({
    ...latestEditor,
    widgets: [{ id: 'latest' }],
  }))

  await EditorCommandHandleMouseMove.handleMouseMove(editorWithHover, 25, 10, false)
  await jest.advanceTimersByTimeAsync(10)
  expect(showHover).toHaveBeenCalledTimes(1)

  await EditorCommandHandleMouseMove.handleMouseMove(editorWithHover, 100, 10, false)
  await jest.advanceTimersByTimeAsync(10)
  expect(showHover.mock.calls[1][1].columnIndex).not.toBe(showHover.mock.calls[0][1].columnIndex)
  expect(Editors.get(editor.uid).newState.widgets).toStrictEqual([{ id: 'latest' }])

  resolveSlowHover?.({
    ...editorWithHover,
    widgets: [{ id: 'stale' }],
  })
  await Promise.resolve()
  await Promise.resolve()
  expect(Editors.get(editor.uid).newState.widgets).toStrictEqual([{ id: 'latest' }])
})

test('handleMouseMove - commits hover removal after moving away', async () => {
  jest.useFakeTimers()
  const editorWithHover = {
    ...editor,
    hoverEnabled: true,
    widgets: [{ id: 'hover' }],
  }
  Editors.set(editor.uid, editorWithHover as any, editorWithHover as any)
  showHover.mockImplementationOnce(async (latestEditor: any) => ({
    ...latestEditor,
    widgets: [],
  }))
  using _mockRpc = RendererWorker.registerMockRpc({
    'Editor.renderPending': jest.fn(),
  })

  await EditorCommandHandleMouseMove.handleMouseMove(editorWithHover, 100, 10, false)
  await jest.advanceTimersByTimeAsync(200)

  expect(Editors.get(editor.uid).newState.widgets).toStrictEqual([])
})

const codeLensViewRow = -0x1_00_00_00_00

test('handleMouseMove - does not open hover over a code lens', async () => {
  jest.useFakeTimers()
  const editorWithCodeLens = {
    ...editor,
    codeLensRows: { 0: [{ extensionId: 'test', id: 1, label: 'lens', providerId: 'test' }] },
    hoverEnabled: true,
    viewLineIndices: [codeLensViewRow, 0],
  }
  Editors.set(editor.uid, editorWithCodeLens as any, editorWithCodeLens as any)
  const renderPending = jest.fn()
  using _mockRpc = RendererWorker.registerMockRpc({
    'Editor.renderPending': renderPending,
  })

  await EditorCommandHandleMouseMove.handleMouseMove(editorWithCodeLens, 25, 10, false)
  await jest.advanceTimersByTimeAsync(200)

  expect(showHover).not.toHaveBeenCalled()
  expect(renderPending).not.toHaveBeenCalled()
  expect(Editors.get(editor.uid).newState).toBe(editorWithCodeLens)

  await EditorCommandHandleMouseMove.handleMouseMove(editorWithCodeLens, 25, 30, false)
  await jest.advanceTimersByTimeAsync(200)

  expect(showHover).toHaveBeenCalledWith(editorWithCodeLens, expect.objectContaining({ rowIndex: 0 }))
})

test('handleMouseMove - dismisses an open hover after moving onto a code lens', async () => {
  jest.useFakeTimers()
  const editorWithHover = {
    ...editor,
    codeLensRows: { 0: [{ extensionId: 'test', id: 1, label: 'lens', providerId: 'test' }] },
    hoverEnabled: true,
    viewLineIndices: [codeLensViewRow, 0],
    widgets: [{ id: WidgetId.Hover }, { id: 'other' }],
  }
  Editors.set(editor.uid, editorWithHover as any, editorWithHover as any)
  const renderPending = jest.fn()
  using _mockRpc = RendererWorker.registerMockRpc({
    'Editor.renderPending': renderPending,
  })

  await EditorCommandHandleMouseMove.handleMouseMove(editorWithHover, 25, 10, false)
  await jest.advanceTimersByTimeAsync(200)

  expect(showHover).not.toHaveBeenCalled()
  expect(Editors.get(editor.uid).newState.widgets).toStrictEqual([{ id: 'other' }])
  expect(renderPending).toHaveBeenCalledWith(editor.uid)
})
