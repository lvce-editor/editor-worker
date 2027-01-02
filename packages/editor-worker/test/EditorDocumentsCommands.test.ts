import { afterEach, beforeEach, expect, jest, test } from '@jest/globals'
import { WidgetId } from '@lvce-editor/constants'
import { MockRpc } from '@lvce-editor/rpc'
import { ExtensionHost, ExtensionManagementWorker, RendererWorker, SyntaxHighlightingWorker, TextMeasurementWorker } from '@lvce-editor/rpc-registry'

const uri = 'file:///test.txt'
const files: Record<string, string> = Object.create(null)
const messages: string[] = []

const invoke = async (method: string, ...args: readonly any[]): Promise<any> => {
  messages.push(method)
  if (method === 'Preferences.getMany') {
    return args[0].map(() => undefined)
  }
  if (method === 'Extensions.getLanguages') {
    return []
  }
  if (method === 'Extensions.executeLanguageProvider') {
    return args[0] === 'comment' ? { found: true, result: ['/*', '*/'] } : { found: false }
  }
  return undefined
}
const mockRpc = MockRpc.create({ commandMap: {}, invoke })
ExtensionHost.set(mockRpc)
ExtensionManagementWorker.set(mockRpc)
RendererWorker.set(mockRpc)
SyntaxHighlightingWorker.set(MockRpc.create({ commandMap: {}, invoke: async () => [{}] }))
TextMeasurementWorker.set(
  MockRpc.create({ commandMap: {}, invoke: async (_method: string, ...params: readonly unknown[]) => (params[0] as string).length * 8 }),
)

jest.unstable_mockModule('../src/parts/FileSystemWorker/FileSystemWorker.ts', () => ({
  invoke: async (_method: string, fileUri: string) => files[fileUri],
}))

const AutoSave = await import('../src/parts/AutoSave/AutoSave.ts')
const { commandMap } = await import('../src/parts/CommandMap/CommandMap.ts')
const EditorDocuments = await import('../src/parts/EditorDocuments/EditorDocuments.ts')
const EditorStates = await import('../src/parts/EditorStates/EditorStates.ts')
const { emptyEditor } = await import('../src/parts/EmptyEditor/EmptyEditor.ts')
const { getColorPickerWorkerCommandMap } = await import('../src/parts/GetColorPickerWorkerCommandMap/GetColorPickerWorkerCommandMap.ts')
const { getFindWidgetWorkerCommandMap } = await import('../src/parts/GetFindWidgetWorkerCommandMap/GetFindWidgetWorkerCommandMap.ts')
const TextDocument = await import('../src/parts/TextDocument/TextDocument.ts')

interface Commit {
  readonly applicationId: string | undefined
  readonly changes: readonly any[]
  // Whether the text and the version were already stored when the listener was called.
  readonly isStored: boolean
  readonly newLines: readonly string[]
  readonly oldLines: readonly string[]
  readonly uri: string
  readonly version: number
}

const commits: Commit[] = []
const subscription = { dispose: () => {} }

const getLines = (uid: number): readonly string[] => EditorStates.get(uid).newState.lines

const getText = (uid: number): string => getLines(uid).join('\n')

const open = (uid: number, lines: readonly string[], options: object = {}): void => {
  const editor: any = {
    ...emptyEditor,
    assetDir: '',
    initial: false,
    invalidStartIndex: 0,
    lines,
    numberOfVisibleLines: 32,
    platform: 1,
    selections: new Uint32Array([0, 0, 0, 0]),
    uid,
    uri,
    ...options,
  }
  EditorStates.set(uid, editor, editor)
}

beforeEach(() => {
  commits.length = 0
  messages.length = 0
  subscription.dispose = EditorDocuments.subscribe((commit) => {
    const uids = EditorStates.getKeys().map(Number)
    const isStored = uids.some((uid) => getLines(uid) === commit.newLines && EditorDocuments.getVersion(uid) === commit.version)
    commits.push({ ...commit, isStored })
  })
})

afterEach(() => {
  subscription.dispose()
  for (const key of EditorStates.getKeys()) {
    AutoSave.dispose(Number(key))
  }
  EditorStates.clear()
})

// Replays the committed changes, starting with the text that was opened.
const verifyCommits = (lines: readonly string[], expectedText: string): void => {
  let currentLines = lines
  let version = 1
  for (const commit of commits) {
    version++
    expect(commit.version).toBe(version)
    expect(commit.isStored).toBe(true)
    expect(commit.oldLines).toStrictEqual(currentLines)
    currentLines = TextDocument.applyEdits({ lines: currentLines, numberOfVisibleLines: 32 }, commit.changes)
    expect(currentLines).toStrictEqual(commit.newLines)
  }
  expect(currentLines.join('\n')).toBe(expectedText)
}

const type = (uid: number, text: string) => commandMap['Editor.handleBeforeInput'](uid, 'insertText', text)

type Change = [name: string, change: (uid: number) => Promise<unknown>, expectedText: string]

const edits: Change[] = [
  ['typing', (uid) => type(uid, 'x'), 'xa #fff\nb'],
  ['setText', (uid) => commandMap['Editor.setText'](uid, 'c\nd\ne'), 'c\nd\ne'],
  ['block comment', (uid) => commandMap['Editor.toggleBlockComment'](uid), '/*a #fff*/\nb'],
  ['document edits', (uid) => commandMap['Editor.applyDocumentEdits'](uid, [{ endOffset: 1, inserted: 'x\ny', startOffset: 0 }]), 'x\ny #fff\nb'],
  [
    'workspace edit',
    (uid) => commandMap['Editor.applyWorkspaceEdit'](uid, [{ edits: [{ deleted: 1, inserted: 'x\ny', offset: 0 }], uri }]),
    'x\ny #fff\nb',
  ],
  [
    'find widget replace',
    (uid) => getFindWidgetWorkerCommandMap()['Editor.applyDocumentEdits'](uid, [{ endOffset: 1, inserted: 'x', startOffset: 0 }]),
    'x #fff\nb',
  ],
  [
    'color picker',
    (uid) => {
      const { newState } = EditorStates.get(uid)
      const colorPicker = { id: WidgetId.ColorPicker, newState: { endOffset: 6, startOffset: 2, undoStackIndex: 0, value: '#fff' }, oldState: {} }
      EditorStates.set(uid, newState, { ...newState, widgets: [colorPicker] })
      return getColorPickerWorkerCommandMap()['Editor.updateColorPickerValue'](uid, '#000000')
    },
    'a #000000\nb',
  ],
]

const replacements: Change[] = [
  [
    'component state',
    (uid) => commandMap['Editor.setComponentState'](uid, { ...commandMap['Editor.getComponentState'](uid), lines: ['a #fff', 'x'] }),
    'a #fff\nx',
  ],
  [
    'reload from disk',
    (uid) => {
      files[uri] = 'a #fff\r\nnew\r\nb'
      return commandMap['Editor.loadContent'](uid, undefined, false, true, true)
    },
    'a #fff\nnew\nb',
  ],
]

const initialLines = ['a #fff', 'b']

test.each([...edits, ...replacements])('%s is one change for both editors', async (_name, change, expectedText) => {
  open(1, initialLines)
  open(2, initialLines)
  await change(1)
  expect(getText(1)).toBe(expectedText)
  expect(getLines(2)).toBe(getLines(1))
  expect(commits).toHaveLength(1)
  verifyCommits(initialLines, expectedText)
})

test.each(edits)('undo and redo of %s are one change each', async (_name, change, expectedText) => {
  open(1, initialLines)
  open(2, initialLines)
  await change(1)
  await commandMap['Editor.undo'](2)
  expect(getLines(2)).toStrictEqual(initialLines)
  expect(getLines(1)).toBe(getLines(2))
  await commandMap['Editor.redo'](1)
  expect(getLines(2)).toBe(getLines(1))
  expect(commits).toHaveLength(3)
  verifyCommits(initialLines, expectedText)
})

test('a workspace edit changes another open document once', async () => {
  const lines = ['other']
  open(1, ['a'])
  open(2, lines, { uri: 'file:///other.txt' })
  await commandMap['Editor.applyWorkspaceEdit'](1, [{ edits: [{ deleted: 5, inserted: 'x\ny', offset: 0 }], uri: 'file:///other.txt' }])
  expect(getText(1)).toBe('a')
  expect(commits).toMatchObject([{ uri: 'file:///other.txt', version: 2 }])
  verifyCommits(lines, 'x\ny')
})

test('selection, scrolling and end of line updates are not text changes', async () => {
  open(1, ['a', 'b'])
  open(2, ['a', 'b'])
  await commandMap['Editor.selectAll'](1)
  await commandMap['Editor.cursorDown'](1)
  await commandMap['Editor.setDeltaY'](1, 10)
  await commandMap['Editor.setEndOfLine'](1, 'crlf')
  await commandMap['Editor.undo'](1)
  expect(commits).toStrictEqual([])
  expect(EditorDocuments.getVersion(1)).toBe(1)
})

test('edits issued together from two editors are committed one after the other', async () => {
  const lines = ['']
  open(1, lines)
  open(2, lines)
  await Promise.all([
    type(1, 'a'),
    type(2, 'b'),
    getFindWidgetWorkerCommandMap()['Editor.applyDocumentEdits'](1, [{ endOffset: 0, inserted: 'c\n', startOffset: 0 }]),
    type(2, 'd'),
    commandMap['Editor.undo'](1),
  ])
  expect(commits).toHaveLength(5)
  expect(getLines(1)).toBe(getLines(2))
  verifyCommits(lines, getText(1))
  // The last edit was undone.
  expect(getLines(1)).toStrictEqual(commits[2].newLines)
})

test('undo restores the text that was typed after an edit in the other editor', async () => {
  open(1, [''])
  open(2, [''])
  await type(2, 'b')
  await commandMap['Editor.applyDocumentEdits'](1, [{ endOffset: 0, inserted: 'c\n', startOffset: 0 }])
  await type(2, 'd')
  expect(getText(2)).toBe('cd\nb')
  await commandMap['Editor.undo'](2)
  expect(getText(2)).toBe('c\nb')
})

test('undo and redo do not notify other workers about the change', async () => {
  open(1, ['a'])
  await type(1, 'x')
  messages.length = 0
  await commandMap['Editor.undo'](1)
  await commandMap['Editor.redo'](1)
  expect(commits).toHaveLength(3)
  // Only the text decorations are queried for the new text.
  expect(new Set(messages)).toStrictEqual(new Set(['Extensions.executeProvidersByEvent']))
})

// Mulberry32, so that a failing sequence can be repeated with its seed.
const createRandom = (seed: number) => {
  let state = seed
  return (max: number): number => {
    state = (state + 0x6d_2b_79_f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t)
    return ((t ^ (t >>> 14)) >>> 0) % max
  }
}

const runRandomCommand = async (random: (max: number) => number, uid: number, isParallel: boolean): Promise<void> => {
  const randomText = () => ['', 'x', 'yz', 'one\ntwo', '\n', '  a\n\nb'][random(6)]
  // The other editor can remove text in the meantime, but never the start of the first line.
  const text = isParallel ? '' : getText(uid)
  const startOffset = random(text.length + 1)
  const endOffset = Math.min(text.length, startOffset + random(6))
  const rowIndex = isParallel ? 0 : random(getLines(uid).length)
  const columnIndex = isParallel ? 0 : random(getLines(uid)[rowIndex].length + 1)
  await commandMap['Editor.setSelections2'](uid, new Uint32Array([rowIndex, columnIndex, rowIndex, columnIndex]))
  switch (random(10)) {
    case 0:
      return commandMap['Editor.setText'](uid, randomText() + randomText())
    case 1:
    case 2:
      return commandMap['Editor.undo'](uid)
    case 3:
      return commandMap['Editor.redo'](uid)
    case 4:
      return commandMap['Editor.applyDocumentEdits'](uid, [
        { endOffset: startOffset, inserted: randomText(), startOffset: random(startOffset + 1) },
        { endOffset: text.length, inserted: randomText(), startOffset: endOffset },
      ])
    case 5:
      return commandMap['Editor.applyWorkspaceEdit'](uid, [
        { edits: [{ deleted: endOffset - startOffset, inserted: randomText(), offset: startOffset }], uri },
      ])
    case 6:
      files[uri] = randomText() + text
      return commandMap['Editor.loadContent'](uid, undefined, false, true, true)
    case 7:
      return commandMap['Editor.selectAll'](uid)
    case 8:
      return commandMap['Editor.insertLineBreak'](uid)
    default:
      return type(uid, 'abc'[random(3)])
  }
}

test('random edits, undo, redo, setText and reloads in two editors', async () => {
  const lines = ['first', '', 'third']
  for (let run = 0; run < 8; run++) {
    const seed = Math.floor(Math.random() * 2 ** 32)
    commits.length = 0
    open(1, lines)
    open(2, lines)
    open(3, lines, { applicationId: 'other' })
    try {
      const random = createRandom(seed)
      for (let i = 0; i < 30; i++) {
        const uid = 1 + random(2)
        if (random(4) === 0) {
          await Promise.all([runRandomCommand(random, uid, true), runRandomCommand(random, 3 - uid, true)])
        } else {
          await runRandomCommand(random, uid, false)
        }
        expect(getLines(1)).toBe(getLines(2))
        verifyCommits(lines, getText(1))
        expect(EditorDocuments.getVersion(1)).toBe(commits.length + 1)
        expect(EditorDocuments.getVersion(2)).toBe(commits.length + 1)
      }
      expect(getLines(3)).toBe(lines)
      expect(EditorDocuments.getVersion(3)).toBe(1)
    } catch (error) {
      throw new Error(`Failed with seed ${seed}`, { cause: error })
    } finally {
      for (const uid of [1, 2, 3]) {
        AutoSave.dispose(uid)
      }
      EditorStates.clear()
    }
  }
})
