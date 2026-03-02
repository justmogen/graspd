import { FlatCompat } from '@eslint/eslintrc'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import prettierConfig from 'eslint-config-prettier'

const compat = new FlatCompat({ baseDirectory: import.meta.dirname })

export default tseslint.config(
  // Ignore generated / build output
  { ignores: ['dist', 'node_modules', 'src/routeTree.gen.ts'] },

  // Airbnb base (React + a11y + import) via legacy compat bridge
  ...compat.extends('airbnb', 'airbnb-typescript'),

  // React Refresh (Vite HMR guard)
  { plugins: { 'react-refresh': reactRefresh } },

  // TypeScript type-checked rules
  ...tseslint.configs.recommendedTypeChecked,

  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.app.json', './tsconfig.node.json'],
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      // ── Project overrides ──────────────────────────────────────────
      'react/react-in-jsx-scope': 'off',          // React 19 JSX transform
      'react/jsx-props-no-spreading': 'off',       // too restrictive for UI libs
      'import/prefer-default-export': 'off',
      'react-refresh/only-export-components': 'warn',

      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      '@typescript-eslint/consistent-type-imports': ['error', { prefer: 'type-imports' }],
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-explicit-any': 'warn',

      'no-console': ['warn', { allow: ['warn', 'error'] }],
      'import/no-duplicates': 'error',
    },
  },

  // Prettier MUST be last — disables all formatting rules that conflict
  prettierConfig,
)
