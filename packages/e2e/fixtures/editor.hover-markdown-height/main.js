import { activate as activateExtensionApi, registerHoverProvider } from '@lvce-editor/api'

const provider = {
  id: 'mdh-hover',
  languageId: 'mdh',
  provideHover() {
    return {
      documentation:
        'Read [MDN Reference](https://developer.mozilla.org/en-US/docs/Web/CSS/color/a/very/long/path/that/would/wrap/onto/several/lines/of/the/hover)',
    }
  },
}

await activateExtensionApi()
registerHoverProvider(provider)
