import { activate, registerSelectionProvider } from '@lvce-editor/api'

await activate()
registerSelectionProvider({
  id: 'test.typescript-selection',
  languageId: 'typescript',
  provideSelections() {
    return [0, 7, 0, 12]
  },
})
