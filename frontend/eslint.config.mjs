import eslint from '@eslint/js';
import prettierConfig from 'eslint-config-prettier';
import importPlugin from 'eslint-plugin-import';
import reactPlugin from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import unusedImports from 'eslint-plugin-unused-imports';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const SOURCE_FILES = ['**/*.{ts,tsx}'];
const TEST_FILES = ['**/*.test.{ts,tsx}'];
const TEST_INFRASTRUCTURE_FILES = ['src/test/**/*', '**/test/mocks/**/*'];
const TOOL_CONFIG_FILES = ['*.config.{ts,mjs}'];

const RESTRICTED_IMPORT_PATHS = [
  {
    name: 'react-router-dom',
    message: "Import routing primitives from 'react-router'.",
  },
];

const RESTRICTED_IMPORT_PATTERNS = [{ group: ['**/dist'] }];

const AXIOS_RESTRICTION = {
  name: 'axios',
  message:
    'Do not call axios directly. Use apiClient and the hooks from src/api.',
};

const DATE_FNS_RESTRICTION = {
  group: ['date-fns', 'date-fns/*'],
  message:
    'Do not import date-fns directly. Use the wrappers from src/shared/utils/date and add a missing one there.',
};

const I18N_IN_TESTS_RESTRICTION = {
  group: ['i18next', 'react-i18next', '**/i18n', '**/i18n/**', '**/locales/**'],
  message:
    'Do not import i18n or translation utilities into test modules. ' +
    'Tests should rely on the real i18n implementation.',
};

const RESTRICTED_GLOBALS = [
  {
    name: 'JSX',
    message: 'Please use React.JSX instead.',
  },
];

const STORAGE_GLOBALS = ['localStorage', 'sessionStorage'].map((name) => ({
  name,
  message:
    'Do not access browser storage directly. Use sessionStore from src/api/session or the useAuth hook.',
}));

export default tseslint.config(
  {
    ignores: ['dist', 'coverage', 'node_modules', 'src/api/schema.d.ts'],
  },
  {
    settings: {
      react: {
        pragma: 'React',
        version: 'detect',
      },
    },
  },
  eslint.configs.recommended,
  tseslint.configs.recommended,
  reactPlugin.configs.flat.recommended,
  reactPlugin.configs.flat['jsx-runtime'],
  reactHooks.configs.flat['recommended-latest'],
  {
    files: SOURCE_FILES,
    languageOptions: {
      globals: globals.browser,
    },
    settings: {
      'import/parsers': {
        '@typescript-eslint/parser': ['.ts', '.tsx'],
      },
      'import/resolver': {
        typescript: {
          project: './tsconfig.json',
        },
      },
    },
    plugins: {
      import: importPlugin,
      'unused-imports': unusedImports,
    },
    rules: {
      ...getBaseRules(),
      ...getTypescriptRules(),
      ...getReactRules(),
      ...getImportRules(),
    },
  },
  {
    files: TEST_FILES,
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [...RESTRICTED_IMPORT_PATHS, AXIOS_RESTRICTION],
          patterns: [
            ...RESTRICTED_IMPORT_PATTERNS,
            DATE_FNS_RESTRICTION,
            I18N_IN_TESTS_RESTRICTION,
          ],
        },
      ],
    },
  },
  {
    files: ['src/api/**/*'],
    ignores: TEST_FILES,
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: RESTRICTED_IMPORT_PATHS,
          patterns: [...RESTRICTED_IMPORT_PATTERNS, DATE_FNS_RESTRICTION],
        },
      ],
    },
  },
  {
    files: ['src/shared/utils/date.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [...RESTRICTED_IMPORT_PATHS, AXIOS_RESTRICTION],
          patterns: RESTRICTED_IMPORT_PATTERNS,
        },
      ],
    },
  },
  {
    files: ['src/api/session.ts', 'src/api/session.test.ts'],
    rules: {
      'no-restricted-globals': ['error', ...RESTRICTED_GLOBALS],
    },
  },
  {
    files: ['**/*.d.ts'],
    rules: {
      '@typescript-eslint/consistent-type-definitions': 'off',
    },
  },
  {
    files: TOOL_CONFIG_FILES,
    languageOptions: {
      globals: globals.node,
    },
    rules: {
      'import/no-default-export': 'off',
    },
  },
  prettierConfig
);

function getBaseRules() {
  return {
    'no-eval': 'error',
    'no-console': ['warn', { allow: ['error', 'warn'] }],
    'no-nested-ternary': 'error',
    eqeqeq: ['error', 'always'],
    'no-restricted-imports': [
      'error',
      {
        paths: [...RESTRICTED_IMPORT_PATHS, AXIOS_RESTRICTION],
        patterns: [...RESTRICTED_IMPORT_PATTERNS, DATE_FNS_RESTRICTION],
      },
    ],
    'no-restricted-syntax': [
      'error',
      {
        selector:
          "MemberExpression[object.name='React'][property.name='createElement']",
        message:
          'Using React.createElement is prohibited due to security concerns. Use JSX instead.',
      },
    ],
    'no-restricted-globals': [
      'error',
      ...RESTRICTED_GLOBALS,
      ...STORAGE_GLOBALS,
    ],
    'no-restricted-properties': [
      'error',
      ...['localStorage', 'sessionStorage'].map((property) => ({
        object: 'window',
        property,
        message:
          'Do not access browser storage directly. Use sessionStore from src/api/session or the useAuth hook.',
      })),
    ],
  };
}

function getTypescriptRules() {
  return {
    '@typescript-eslint/explicit-function-return-type': [
      'error',
      {
        allowExpressions: true,
        allowTypedFunctionExpressions: true,
      },
    ],
    '@typescript-eslint/no-use-before-define': 'off',
    '@typescript-eslint/no-unused-vars': [
      'warn',
      { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
    ],
    '@typescript-eslint/no-unused-expressions': [
      'error',
      {
        allowShortCircuit: true,
        allowTaggedTemplates: true,
      },
    ],
    '@typescript-eslint/no-restricted-types': [
      'error',
      {
        types: {
          'React.VFC': {
            message: 'Please use React.FC instead.',
            fixWith: 'React.FC',
          },
          VFC: {
            message: 'Please use React.FC instead.',
            fixWith: 'React.FC',
          },
        },
      },
    ],
    '@typescript-eslint/array-type': ['error', { default: 'generic' }],
    '@typescript-eslint/consistent-type-definitions': ['error', 'type'],
    '@typescript-eslint/consistent-type-imports': [
      'error',
      { prefer: 'type-imports', fixStyle: 'separate-type-imports' },
    ],
    '@typescript-eslint/consistent-type-assertions': [
      'error',
      { assertionStyle: 'as', objectLiteralTypeAssertions: 'never' },
    ],
    '@typescript-eslint/naming-convention': [
      'error',
      {
        selector: 'variable',
        format: ['strictCamelCase', 'StrictPascalCase', 'UPPER_CASE'],
        leadingUnderscore: 'allow',
      },
      {
        selector: 'variable',
        modifiers: ['destructured'],
        format: null,
      },
      {
        selector: 'function',
        format: ['strictCamelCase', 'StrictPascalCase'],
      },
      {
        selector: 'parameter',
        format: ['strictCamelCase', 'StrictPascalCase'],
        leadingUnderscore: 'allow',
      },
      {
        selector: 'parameter',
        modifiers: ['destructured'],
        format: null,
      },
      {
        selector: 'typeLike',
        format: ['StrictPascalCase'],
      },
      {
        selector: 'enumMember',
        format: ['StrictPascalCase'],
      },
    ],
  };
}

function getReactRules() {
  return {
    'react/self-closing-comp': ['error', { component: true, html: true }],
    'react/jsx-curly-brace-presence': [
      'warn',
      { props: 'never', children: 'never' },
    ],
    'react/jsx-key': ['error', { checkFragmentShorthand: true }],
    'react/prop-types': 'off',
    'react/no-danger': 'error',
    'react/display-name': 'off',
    'react/jsx-uses-react': 'error',
    'react/jsx-no-useless-fragment': [
      'error',
      {
        allowExpressions: true,
      },
    ],
    'react/jsx-fragments': ['error', 'syntax'],
    'react/destructuring-assignment': ['error', 'always'],
    'react/function-component-definition': [
      'error',
      {
        namedComponents: 'arrow-function',
        unnamedComponents: 'arrow-function',
      },
    ],
    'react/forbid-dom-props': ['error', { forbid: ['style'] }],
    'react/forbid-component-props': ['error', { forbid: ['style'] }],
    'react-hooks/rules-of-hooks': 'error',
    'react-hooks/exhaustive-deps': 'warn',
  };
}

function getImportRules() {
  return {
    'import/no-relative-packages': 'error',
    'import/no-default-export': 'error',
    'import/no-duplicates': 'error',
    'import/first': 'error',
    'import/newline-after-import': 'error',
    'import/order': [
      'error',
      {
        groups: [
          'builtin',
          'external',
          'internal',
          'parent',
          'sibling',
          'index',
        ],
        alphabetize: { order: 'asc', caseInsensitive: true },
        'newlines-between': 'never',
      },
    ],
    'import/no-extraneous-dependencies': [
      'error',
      {
        devDependencies: [
          ...TEST_FILES,
          ...TEST_INFRASTRUCTURE_FILES,
          ...TOOL_CONFIG_FILES,
        ],
      },
    ],
    'unused-imports/no-unused-imports': 'error',
  };
}
