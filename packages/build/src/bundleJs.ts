import pluginTypeScript from '@babel/preset-typescript'
import { babel } from '@rollup/plugin-babel'
import { nodeResolve } from '@rollup/plugin-node-resolve'
import { join, normalize } from 'path'
import { rollup, type Plugin, type RollupOptions, type RollupOutput } from 'rollup'
import { root } from './root.ts'

const options: RollupOptions = {
  input: join(root, 'packages/editor-worker/src/editorWorkerMain.ts'),
  preserveEntrySignatures: 'exports-only',
  treeshake: {
    propertyReadSideEffects: false,
  },
  output: {
    dir: join(root, '.tmp/dist/dist'),
    entryFileNames: 'editorWorkerMain.js',
    format: 'es',
    inlineDynamicImports: true,
    freeze: false,
    generatedCode: {
      constBindings: true,
      objectShorthand: true,
    },
  },
  external: ['electron', 'ws'],
  plugins: [
    babel({
      babelHelpers: 'bundled',
      extensions: ['.js', '.jsx', '.ts', '.tsx'],
      presets: [pluginTypeScript],
    }),
    nodeResolve(),
  ],
}

const getRenderedModuleIds = ({ output }: RollupOutput): readonly string[] => {
  const moduleIds: string[] = []
  for (const item of output) {
    if (item.type === 'chunk') {
      for (const [moduleId, renderedModule] of Object.entries(item.modules)) {
        if (renderedModule.renderedLength > 0) {
          moduleIds.push(moduleId)
        }
      }
    }
  }
  return moduleIds
}

/**
 * Bundles the worker and the diff sdk and returns the ids of all modules whose code ended up in the output.
 */
export const bundleJs = async (): Promise<readonly string[]> => {
  const input = await rollup({
    ...options,
    plugins: [
      {
        name: 'disable-sdk-command-tracking',
        load(id) {
          if (normalize(id) === join(root, 'packages/editor-worker/src/parts/TrackStateCommands/TrackStateCommands.ts')) {
            return 'export const trackStateCommands = false'
          }
          return null
        },
      },
      ...(options.plugins as Plugin[]),
    ],
  })
  const output = Array.isArray(options.output) ? options.output[0] : options.output
  let moduleIds: readonly string[]
  try {
    moduleIds = getRenderedModuleIds(await input.write(output!))
  } finally {
    await input.close()
  }
  const sdk = await rollup({
    ...options,
    external: [...(options.external as string[]), '@lvce-editor/rpc-registry'],
    input: join(root, 'packages/editor-worker/src/diffSdk.ts'),
  })
  try {
    moduleIds = [...moduleIds, ...getRenderedModuleIds(await sdk.write({ ...output, entryFileNames: 'diff-sdk.js' }))]
  } finally {
    await sdk.close()
  }
  return moduleIds
}
