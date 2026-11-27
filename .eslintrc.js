// https://docs.expo.dev/guides/using-eslint/

// The folder rules in CLAUDE.md ("Code layout"): imports flow app → features → shared, and only through `@/` or `./`
const parentImports = {
  group: ['../*'],
  message: 'Import another folder through `@/…`; `./` is only for the same folder.',
};
const appImports = { group: ['@/app/*'], message: 'Only expo-router imports routes.' };
const featureImports = {
  group: ['@/features/*'],
  message: 'Shared code (src/components, hooks, api, stores, lib, utils, …) must not depend on a feature.',
};

module.exports = {
  extends: ['expo', 'prettier'],
  plugins: ['prettier', 'unused-imports'],
  rules: {
    'prettier/prettier': 'warn',
    'no-unused-vars': 'off', // or "@typescript-eslint/no-unused-vars": "off",
    'unused-imports/no-unused-imports': 'warn',
    'unused-imports/no-unused-vars': [
      'warn',
      {
        vars: 'all',
        varsIgnorePattern: '^_',
        args: 'after-used',
        argsIgnorePattern: '^_',
      },
    ],
    'no-restricted-imports': ['error', { patterns: [parentImports] }],
  },
  ignorePatterns: ['/dist/*'],
  overrides: [
    {
      files: ['*.ts', '*.tsx', '*.d.ts'],
      parserOptions: {
        project: './tsconfig.json',
      },
    },
    {
      files: ['src/features/**'],
      rules: { 'no-restricted-imports': ['error', { patterns: [parentImports, appImports] }] },
    },
    {
      files: ['src/{api,components,constants,hooks,lib,modules,perf,stores,themes,utils}/**'],
      rules: { 'no-restricted-imports': ['error', { patterns: [parentImports, appImports, featureImports] }] },
    },
  ],
};
