// @ts-check
import withNuxt from './.nuxt/eslint.config.mjs'

export default withNuxt(
  // Generated output and tooling folders are not project code
  { ignores: ['.github/**', '.output/**', '.nuxt/**', 'dist/**', 'deploy/**'] },
  // Your custom configs here
  {
    rules: {
      'vue/no-multiple-template-root': 'off',
    },
  }
)
