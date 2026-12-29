import { expect, test } from '@jest/globals'
import { ExtensionManagementWorker } from '@lvce-editor/rpc-registry'
import * as DecorationType from '../src/parts/DecorationType/DecorationType.ts'
import * as EditorCommandHandleMouseMoveWithAltKey from '../src/parts/EditorCommand/EditorCommandHandleMouseMoveWithAltKey.ts'
import * as LinkDetection from '../src/parts/LinkDetection/LinkDetection.ts'

const createEditor = (lines: readonly string[], decorations: readonly number[] = []) => {
  return {
    charWidth: 10,
    decorations,
    deltaX: 0,
    deltaY: 0,
    fontFamily: 'monospace',
    fontSize: 14,
    fontWeight: 400,
    isMonospaceFont: true,
    letterSpacing: 0,
    lines,
    rowHeight: 20,
    tabSize: 2,
    x: 0,
    y: 0,
  }
}

const definition = {
  endOffset: 6,
  startOffset: 0,
  uri: 'file:///definition.xyz',
}

test('handleMouseMoveWithAltKey - decorates the hovered word when a definition exists', async () => {
  using mockRpc = ExtensionManagementWorker.registerMockRpc({
    'Extensions.executeLanguageProvider': async () => ({ found: true, result: definition }),
  })
  const editor = createEditor(['before target after'])

  const result = await EditorCommandHandleMouseMoveWithAltKey.handleMouseMoveWithAltKey(editor, 90, 10)

  expect(result.decorations).toStrictEqual([7, 6, DecorationType.DefinitionLink, 0])
  expect(mockRpc.invocations[0][4]).toBe(9)
})

test('handleMouseMoveWithAltKey - computes offsets on later lines', async () => {
  using mockRpc = ExtensionManagementWorker.registerMockRpc({
    'Extensions.executeLanguageProvider': async () => ({ found: true, result: definition }),
  })
  const editor = createEditor(['first', 'target'])

  const result = await EditorCommandHandleMouseMoveWithAltKey.handleMouseMoveWithAltKey(editor, 20, 25)

  expect(result.decorations).toStrictEqual([6, 6, DecorationType.DefinitionLink, 0])
  expect(mockRpc.invocations[0][4]).toBe(8)
})

test('handleMouseMoveWithAltKey - preserves existing decorations', async () => {
  using _mockRpc = ExtensionManagementWorker.registerMockRpc({
    'Extensions.executeLanguageProvider': async () => ({ found: true, result: definition }),
  })
  const editor = createEditor(['target'], [10, 3, DecorationType.Link, 0])

  const result = await EditorCommandHandleMouseMoveWithAltKey.handleMouseMoveWithAltKey(editor, 20, 10)

  expect(result.decorations).toStrictEqual([10, 3, DecorationType.Link, 0, 0, 6, DecorationType.DefinitionLink, 0])
})

test('handleMouseMoveWithAltKey - replaces a previous definition link', async () => {
  using _mockRpc = ExtensionManagementWorker.registerMockRpc({
    'Extensions.executeLanguageProvider': async () => ({ found: true, result: definition }),
  })
  const editor = createEditor(['before target'], [0, 6, DecorationType.DefinitionLink, 0])

  const result = await EditorCommandHandleMouseMoveWithAltKey.handleMouseMoveWithAltKey(editor, 90, 10)

  expect(result.decorations).toStrictEqual([7, 6, DecorationType.DefinitionLink, 0])
})

test('handleMouseMoveWithAltKey - avoids another provider request within the decorated word', async () => {
  using mockRpc = ExtensionManagementWorker.registerMockRpc({
    'Extensions.executeLanguageProvider': async () => ({ found: true, result: definition }),
  })
  const editor = createEditor(['target'], [0, 6, DecorationType.DefinitionLink, 0])

  const result = await EditorCommandHandleMouseMoveWithAltKey.handleMouseMoveWithAltKey(editor, 40, 10)

  expect(result).toBe(editor)
  expect(mockRpc.invocations).toStrictEqual([])
})

test('handleMouseMoveWithAltKey - clears the previous link when there is no definition', async () => {
  using _mockRpc = ExtensionManagementWorker.registerMockRpc({
    'Extensions.executeLanguageProvider': async () => ({ found: true, result: undefined }),
  })
  const editor = createEditor(['target'], [10, 2, DecorationType.DefinitionLink, 0])

  const result = await EditorCommandHandleMouseMoveWithAltKey.handleMouseMoveWithAltKey(editor, 0, 10)

  expect(result.decorations).toStrictEqual([])
})

test('handleMouseMoveWithAltKey - clears the previous link when no provider exists', async () => {
  using _mockRpc = ExtensionManagementWorker.registerMockRpc({
    'Extensions.executeLanguageProvider': async () => ({ found: false }),
  })
  const editor = createEditor(['target'], [10, 2, DecorationType.DefinitionLink, 0])

  const result = await EditorCommandHandleMouseMoveWithAltKey.handleMouseMoveWithAltKey(editor, 0, 10)

  expect(result.decorations).toStrictEqual([])
})

test('handleMouseMoveWithAltKey - does not request a definition over whitespace', async () => {
  using mockRpc = ExtensionManagementWorker.registerMockRpc({
    'Extensions.executeLanguageProvider': async () => ({ found: true, result: definition }),
  })
  const editor = createEditor([' target'], [1, 6, DecorationType.DefinitionLink, 0])

  const result = await EditorCommandHandleMouseMoveWithAltKey.handleMouseMoveWithAltKey(editor, 0, 10)

  expect(result.decorations).toStrictEqual([])
  expect(mockRpc.invocations).toStrictEqual([])
})

test('handleMouseMoveWithAltKey - rethrows definition provider errors', async () => {
  using _mockRpc = ExtensionManagementWorker.registerMockRpc({
    'Extensions.executeLanguageProvider': async () => {
      throw new Error('provider failed')
    },
  })
  const editor = createEditor(['target'])

  await expect(EditorCommandHandleMouseMoveWithAltKey.handleMouseMoveWithAltKey(editor, 0, 10)).rejects.toThrow('provider failed')
})

const withLinks = (lines: readonly string[], decorations: readonly number[] = []) => {
  const linkDecorations = LinkDetection.detectAllLinksAsDecorations({ largeFile: false, lines })
  return createEditor(lines, [...linkDecorations, ...decorations])
}

test('handleMouseMoveWithAltKey - decorates the whole URL without requesting a definition', async () => {
  using mockRpc = ExtensionManagementWorker.registerMockRpc({
    'Extensions.executeLanguageProvider': async () => ({ found: true, result: definition }),
  })
  const editor = withLinks(['see https://github.com here'])

  const result = await EditorCommandHandleMouseMoveWithAltKey.handleMouseMoveWithAltKey(editor, 70, 10)

  expect(result.decorations).toStrictEqual([4, 18, DecorationType.Link, 0, 4, 18, DecorationType.DefinitionLink, 0])
  expect(mockRpc.invocations).toStrictEqual([])
})

test('handleMouseMoveWithAltKey - keeps the URL decoration when hovering its start and end-adjacent characters', async () => {
  using _mockRpc = ExtensionManagementWorker.registerMockRpc({
    'Extensions.executeLanguageProvider': async () => ({ found: false }),
  })
  const editor = withLinks(['see https://github.com here'])

  const atStart = await EditorCommandHandleMouseMoveWithAltKey.handleMouseMoveWithAltKey(editor, 40, 10)
  expect(atStart.decorations).toStrictEqual([4, 18, DecorationType.Link, 0, 4, 18, DecorationType.DefinitionLink, 0])
})

test('handleMouseMoveWithAltKey - returns the same editor while hovering within the same URL', async () => {
  using mockRpc = ExtensionManagementWorker.registerMockRpc({
    'Extensions.executeLanguageProvider': async () => ({ found: true, result: definition }),
  })
  const editor = withLinks(['see https://github.com here'], [4, 18, DecorationType.DefinitionLink, 0])

  const result = await EditorCommandHandleMouseMoveWithAltKey.handleMouseMoveWithAltKey(editor, 110, 10)

  expect(result).toBe(editor)
  expect(mockRpc.invocations).toStrictEqual([])
})

test('handleMouseMoveWithAltKey - moving between two URLs highlights only the hovered one', async () => {
  using _mockRpc = ExtensionManagementWorker.registerMockRpc({
    'Extensions.executeLanguageProvider': async () => ({ found: false }),
  })
  const editor = withLinks(['https://a.dev x https://b.dev'], [0, 13, DecorationType.DefinitionLink, 0])

  // column 20 is inside the second URL, which starts at offset 16
  const result = await EditorCommandHandleMouseMoveWithAltKey.handleMouseMoveWithAltKey(editor, 200, 10)

  expect(result.decorations).toStrictEqual([0, 13, DecorationType.Link, 0, 16, 13, DecorationType.Link, 0, 16, 13, DecorationType.DefinitionLink, 0])
})

test('handleMouseMoveWithAltKey - does not highlight a URL when hovering just past its end', async () => {
  using mockRpc = ExtensionManagementWorker.registerMockRpc({
    'Extensions.executeLanguageProvider': async () => ({ found: false }),
  })
  const editor = withLinks(['see https://github.com here'])

  // column 22 is the space directly after the URL, so the existing word path handles it
  const result = await EditorCommandHandleMouseMoveWithAltKey.handleMouseMoveWithAltKey(editor, 220, 10)

  expect(result.decorations).toStrictEqual([4, 18, DecorationType.Link, 0])
  expect(mockRpc.invocations[0][4]).toBe(22)
})
