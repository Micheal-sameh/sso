import js from '@eslint/js';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
    {
        ignores: ['public/**', 'vendor/**', 'node_modules/**', 'storage/**', 'bootstrap/**', 'wordpress/**', 'test-results/**', 'playwright-report/**'],
    },
    js.configs.recommended,
    ...tseslint.configs.recommended,
    {
        files: ['resources/ts/**/*.{ts,tsx}'],
        ...reactHooks.configs.flat['recommended-latest'],
    },
    {
        files: ['resources/ts/**/*.{ts,tsx}'],
        ...jsxA11y.flatConfigs.recommended,
        languageOptions: {
            ...jsxA11y.flatConfigs.recommended.languageOptions,
            globals: globals.browser,
        },
    },
    {
        files: ['*.{js,ts,mjs}', 'resources/scripts/**/*.{js,mjs}', 'e2e/**/*.ts'],
        languageOptions: { globals: globals.node },
    },
    {
        rules: {
            '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
        },
    },
    {
        files: ['resources/ts/**/*.{ts,tsx}'],
        rules: {
            // Check autoFocus on DOM elements only, not an autoFocus prop passed to our own components.
            'jsx-a11y/no-autofocus': ['error', { ignoreNonDOM: true }],
        },
    },
);
