import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';

// Core ESLint does not see JSX names as used variables, hence the capitalised-name exception.
const unusedVars = ['error', { varsIgnorePattern: '^[A-Z]', argsIgnorePattern: '^([A-Z]|_)' }];

export default [
  { ignores: ['dist/', 'node_modules/'] },
  js.configs.recommended,
  {
    files: ['src/**/*.{js,jsx}'],
    plugins: { 'react-hooks': reactHooks },
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    rules: { ...reactHooks.configs.recommended.rules, 'no-unused-vars': unusedVars, eqeqeq: 'error' },
  },
  { files: ['public/*.js'], languageOptions: { sourceType: 'script', globals: globals.browser } },
  { files: ['*.config.js', 'tests/**/*.js'], languageOptions: { globals: globals.node } },
];
