// The WebView pages load plain <script> files that share globals, so each file declares what the others provide.
const js = require('@eslint/js');
const globals = require('globals');

const shared = {
  // common.js
  Nav: 'readonly', h: 'readonly', $: 'readonly', pick: 'readonly', shuffle: 'readonly', brandMark: 'readonly',
  // logic.js, content.js, splash.js
  Logic: 'readonly', WORDS: 'writable', makePhrase: 'readonly', makeWordChoice: 'readonly', PRAISE: 'writable', OOPS: 'writable',
  setContentLang: 'readonly', spellingWords: 'readonly', I18N: 'readonly', t: 'readonly',
  playSplash: 'readonly', SPLASH_MS: 'readonly',
  // Android bridge and the local, untracked photos/fotos.js
  Android: 'writable', FOTOS: 'readonly', APODOS: 'readonly',
};

module.exports = [
  { ignores: ['build/**', 'app/build/**', '.gradle/**', 'coverage/**', 'node_modules/**', 'photos/**', 'photos-tv/**', 'app/src/main/assets/photos/**', '.agents/**'] },
  js.configs.recommended,
  {
    files: ['app/src/main/assets/**/*.js', 'docs/**/*.js'],
    languageOptions: { ecmaVersion: 2022, sourceType: 'script', globals: { ...globals.browser, ...shared, module: 'readonly' } },
    rules: {
      // Top-level functions are used by the other scripts on the page.
      'no-unused-vars': ['error', { vars: 'local', args: 'after-used', argsIgnorePattern: '^_' }],
      'no-redeclare': ['error', { builtinGlobals: false }],
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      'prefer-const': 'error',
      'no-var': 'error',
    },
  },
  {
    files: ['test/**/*.js', 'scripts/**/*.js', 'eslint.config.js'],
    languageOptions: { ecmaVersion: 2022, sourceType: 'commonjs', globals: { ...globals.node } },
  },
];
