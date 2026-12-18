import { defineConfig } from 'eslint/config'
import * as config from '@lvce-editor/eslint-config'

export default defineConfig([
  ...config.default,
  ...config.recommendedVirtualDom,
  ...config.recommendedActions,
  ...config.recommendedTsconfig,
  {
    ignores: [
      'dist',
      'coverage',
      'scripts',
      'rollup.config.js',
      'eslint.config.js',
      'src/testWorkerMain.ts',
      '.tmp',
      '**/coverage/**',
      '**/fixtures/**',
    ],
  },
  {
    rules: {
      '@cspell/spellchecker': 'off',
      'github-actions/permissions': 'off',
      'jest/no-disabled-tests': 'off',
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/ban-ts-comment': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
      '@typescript-eslint/no-unsafe-assignment': 'off',
      'unicorn/prefer-short-arrow-method': 'off',
      '@typescript-eslint/no-unsafe-call': 'off',
      '@typescript-eslint/no-unsafe-return': 'off',
      '@typescript-eslint/no-unsafe-argument': 'off',
      'no-useless-catch': 'off',
      '@typescript-eslint/explicit-function-return-type': 'off',
      'no-ex-assign': 'off',
      '@typescript-eslint/require-await': 'off',
      '@typescript-eslint/restrict-template-expressions': 'off',
      '@typescript-eslint/restrict-plus-operands': 'off',
      '@typescript-eslint/no-unused-vars': 'off',
      'no-undef': 'off',
      '@typescript-eslint/no-floating-promises': 'off',
      '@typescript-eslint/no-empty-object-type': 'off',
      '@typescript-eslint/no-confusing-void-expression': 'off',
      '@typescript-eslint/no-unused-expressions': 'off',
      '@typescript-eslint/await-thenable': 'off',
      'no-useless-escape': 'off',
      '@typescript-eslint/no-deprecated': 'off',
      'no-constant-condition': 'off',
      '@typescript-eslint/no-unnecessary-condition': 'off',
      '@typescript-eslint/no-unnecessary-type-parameters': 'off',
      '@typescript-eslint/no-non-null-assertion': 'off',
      '@typescript-eslint/no-misused-promises': 'off',
      'prefer-const': 'off',
      '@typescript-eslint/return-await': 'off',
      'no-empty': 'off',
      '@typescript-eslint/no-dynamic-delete': 'off',
      'jest/no-identical-title': 'off',
      '@typescript-eslint/prefer-readonly-parameter-types': 'off',
      'unicorn/no-array-for-each': 'off',
      'unicorn/prefer-number-properties': 'off',
      'unicorn/no-empty-file': 'off',
      'unicorn/no-array-method-this-argument': 'off',
      'unicorn/no-await-expression-member': 'off',
      'jest/no-restricted-jest-methods': 'off',
      'unicorn/no-immediate-mutation': 'off',
      'unicorn/empty-brace-spaces': 'off',
      'unicorn/no-nested-ternary': 'off',
      'no-useless-assignment': 'off',
      'sonarjs/cognitive-complexity': 'off',
      'sonarjs/no-dead-store': 'off',
      'sonarjs/no-duplicated-branches': 'off',
      'sonarjs/no-identical-functions': 'off',
      'sonarjs/no-nested-conditional': 'off',
      'sonarjs/no-redundant-boolean': 'off',
      'sonarjs/regex-complexity': 'off',
      'sonarjs/single-char-in-character-classes': 'off',
      'devcontainer/post-create-command': 'off',
    },
  },
  {
    // Advisories are published independently of commits, so the bundled dependency audit needs a schedule.
    files: ['.github/workflows/audit.yml'],
    rules: {
      'github-actions/on': 'off',
    },
  },
  {
    files: [
      'packages/editor-worker/src/parts/{ColorPickerWorker,EditorCommand,EditorCompletionDetailWidget,EditorFolding,EditorScrolling,EditorSourceActionFocusNext,HandleSettingsChanged,HandleWheel,HotReload,HoverWorker,LoadContent,LoadHoverContent,MeasureTextWidthState,RenameWorker,Resize,SafeTokenizeLine,SourceActionWorker,SyncIncremental,SyntaxHighlightingState,TextDocument,TokenizerState}/**/*.ts',
    ],
    rules: {
      'virtual-dom/prefer-state-destructuring': 'off',
    },
  },
  {
    files: [
      'packages/editor-worker/src/parts/EditorCommand/{EditorCommandDeleteHorizontal,EditorCommandMoveLineDown,EditorCommandMoveLineUp,EditorIndent}.ts',
      'packages/editor-worker/src/parts/EditorCommand/EditorCommandSave/showSaveErrorDialog.ts',
    ],
    rules: {
      'virtual-dom/no-object-attribute-values': 'off',
      'virtual-dom/prefer-constants': 'off',
    },
  },
  {
    files: ['packages/editor-worker/src/parts/EditorMessageWidget/**/*.ts'],
    rules: {
      'virtual-dom/no-inline-style': 'off',
    },
  },
  {
    files: ['packages/editor-worker/src/parts/GetSearchToggleButtonVirtualDom/**/*.ts'],
    rules: {
      'virtual-dom/no-inline-event-handlers': 'off',
    },
  },
  {
    files: ['packages/editor-worker/test/**/*.ts'],
    rules: {
      'virtual-dom/no-inline-style': 'off',
      'virtual-dom/no-object-attribute-values': 'off',
      'virtual-dom/no-raw-text-children': 'off',
      'virtual-dom/prefer-constants': 'off',
      'virtual-dom/prefer-merge-class-names': 'off',
      'virtual-dom/prefer-state-destructuring': 'off',
    },
  },
  {
    files: ['packages/{e2e,e2e-integration}/**/*.ts'],
    rules: {
      'e2e/no-timeouts': 'off',
      'e2e/prefer-filesystem-set-files': 'off',
    },
  },
  {
    // The application runtime has its own Node version in the pinned checkout.
    files: ['.github/workflows/integration.yml'],
    rules: { 'github-actions/node-version-file': 'off', 'github-actions/on': 'off' },
  },
  {
    // Preserve real DOM input events covered by the migrated application scenarios.
    files: ['packages/e2e-integration/src/viewlet.editor-breadcrumbs-json-icons.ts'],
    rules: { '@typescript-eslint/no-deprecated': 'off' },
  },
])
