import path from 'path'

import { RuleTester } from '@typescript-eslint/rule-tester'

export const getFilename = (filePath: string): string => path.resolve(__dirname, filePath)

export const ruleTester = new RuleTester({
  languageOptions: {
    parser: require('@typescript-eslint/parser'),
    parserOptions: {
      ecmaVersion: 2020,
      sourceType: 'module',
    },
  },
})
