// Replaces eslint-config-airbnb-typescript, which does not support ESLint 9 or later. The rules
// it enabled are set explicitly below, with the same options.
import js from '@eslint/js';
import comments from '@eslint-community/eslint-plugin-eslint-comments/configs';
import prettier from 'eslint-config-prettier/flat';
import { createNodeResolver, flatConfigs as importConfigs } from 'eslint-plugin-import-x';
import promise from 'eslint-plugin-promise';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

export default defineConfig(
    {
        ignores: ['dist/**', 'examples/**', '**/*.js', '**/*.mjs', '**/*.cjs'],
    },
    {
        files: ['**/*.ts'],
        extends: [
            js.configs.recommended,
            tseslint.configs.recommended,
            comments.recommended,
            promise.configs['flat/recommended'],
            prettier,
        ],
        plugins: { 'import-x': importConfigs.typescript.plugins['import-x'] },
        languageOptions: {
            parserOptions: {
                tsconfigRootDir: import.meta.dirname,
                project: ['./tsconfig-eslint.json'],
            },
        },
        settings: {
            'import-x/resolver-next': [
                createNodeResolver({
                    extensions: ['.mjs', '.js', '.jsx', '.json', '.ts', '.tsx', '.d.ts'],
                }),
            ],
            'import-x/extensions': ['.js', '.mjs', '.jsx', '.ts', '.tsx', '.d.ts'],
            'import-x/external-module-folders': ['node_modules', 'node_modules/@types'],
        },
        rules: {
            eqeqeq: 'error',

            // Severities of the typescript-eslint v5 recommended config.
            '@typescript-eslint/no-explicit-any': 'warn',
            '@typescript-eslint/no-non-null-assertion': 'warn',
            '@typescript-eslint/no-unused-vars': [
                'warn',
                { vars: 'all', args: 'after-used', ignoreRestSiblings: true, caughtErrors: 'none' },
            ],
            // Moved from typescript-eslint's recommended config to its stylistic config in v8.
            '@typescript-eslint/adjacent-overload-signatures': 'error',
            '@typescript-eslint/no-inferrable-types': 'error',
            // Dropped from eslint:recommended in ESLint 9.
            'no-inner-declarations': 'error',

            // Previously enabled by eslint-config-airbnb-typescript.
            '@typescript-eslint/default-param-last': 'error',
            '@typescript-eslint/dot-notation': ['error', { allowKeywords: true }],
            '@typescript-eslint/naming-convention': [
                'error',
                { selector: 'variable', format: ['camelCase', 'PascalCase', 'UPPER_CASE'] },
                { selector: 'function', format: ['camelCase', 'PascalCase'] },
                { selector: 'typeLike', format: ['PascalCase'] },
            ],
            '@typescript-eslint/no-dupe-class-members': 'error',
            '@typescript-eslint/no-empty-function': [
                'error',
                { allow: ['arrowFunctions', 'functions', 'methods'] },
            ],
            '@typescript-eslint/no-implied-eval': 'error',
            '@typescript-eslint/no-loop-func': 'error',
            '@typescript-eslint/no-redeclare': 'error',
            '@typescript-eslint/no-shadow': 'error',
            '@typescript-eslint/no-unused-expressions': [
                'error',
                { allowShortCircuit: false, allowTernary: false, allowTaggedTemplates: false },
            ],
            '@typescript-eslint/no-use-before-define': [
                'error',
                { functions: true, classes: true, variables: true },
            ],
            '@typescript-eslint/no-useless-constructor': 'error',
            '@typescript-eslint/only-throw-error': 'error',
            '@typescript-eslint/return-await': ['error', 'in-try-catch'],
            'import-x/extensions': [
                'error',
                'ignorePackages',
                { js: 'never', mjs: 'never', jsx: 'never', ts: 'never', tsx: 'never' },
            ],
            'import-x/no-extraneous-dependencies': [
                'error',
                {
                    devDependencies: ['tests/**', '**/*{.,_}{test,spec}.{ts,tsx}'],
                    optionalDependencies: false,
                    // Tests import the library by its own name, mapped to src by tsconfig and Jest.
                    whitelist: ['deepl-node'],
                },
            ],
        },
    },
);
