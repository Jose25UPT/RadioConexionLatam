import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist'] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': [
        'warn',
        { allowConstantExport: true },
      ],
      // Deuda técnica: el panel heredado usa `any` en respuestas de API.
      // Se mantiene como aviso para no bloquear el pipeline mientras se tipa.
      '@typescript-eslint/no-explicit-any': 'warn',
      // Los `catch {}` vacíos son intencionales en llamadas best-effort.
      'no-empty': ['error', { allowEmptyCatch: true }],
    },
  }
);
