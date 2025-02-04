import path from 'path'

import { AST_NODE_TYPES, ESLintUtils } from '@typescript-eslint/utils'

const { RuleTester } = ESLintUtils

import rule, { HAS_UNSORTED_KEYS_MESSAGE_ID } from '../src/rules/sort-keys'

const getFilename = (filePath: string): string => path.resolve('./tests', filePath)

const ruleTester = new RuleTester({
  parser: '@typescript-eslint/parser',
  plugins: ['@typescript-eslint'],
  parserOptions: {
    ecmaVersion: 2015,
    project: getFilename('tsconfig.json'),
    sourceType: 'module',
  },
})

ruleTester.run('sort-keys', rule, {
  valid: [
    {
      code: `
      // @sort-keys:deep:reversed
      const object = {
        B: string,
        A: { b: string, a: string, },
      }
      `,
      filename: getFilename('main.ts'),
    },
    {
      code: `
      // @sort-keys:deep(1):reversed
      const object = {
        B: string,
        A: { a: string, b: string, },
      }
      `,
      filename: getFilename('main.ts'),
    },
    {
      code: `
      // @sort-keys:deep(2):reversed
      const object = {
        B: string,
        A: { b: string, a: string, },
      }
      `,
      filename: getFilename('main.ts'),
    },
    {
      code: `
      // @sort-keys:deep:reversed
      interface DeepMockInterface {
        B: string
        A: { b: string, a: string, }
      }
      `,
      filename: getFilename('main.ts'),
    },
    {
      code: `
      // @sort-keys:deep(1):reversed
      interface DeepMockInterface {
        B: string
        A: { a: string, b: string, }
      }
      `,
      filename: getFilename('main.ts'),
    },
    {
      code: `
      // @sort-keys:deep(2):reversed
      interface DeepMockInterface {
        B: string
        A: { b: string, a: string, }
      }
      `,
      filename: getFilename('main.ts'),
    },
    {
      code: `
          // @sort-keys:deep:reversed
          const object = {
            /**
             * Outer second
             */
            b: 3,
            a: {
              /**
               * Inner second
               */
              y: 2,
              /**
               * Inner first
               */
              x: 1
            }
          }`,
      filename: getFilename('main.ts'),
    },
  ],
  invalid: [
    {
      code: `
      // @sort-keys:deep:reversed
      interface DeepMockInterface {
        A: string
        B: string
      }
      `,
      errors: [{ messageId: HAS_UNSORTED_KEYS_MESSAGE_ID, type: AST_NODE_TYPES.TSInterfaceBody }],
      output: `
      // @sort-keys:deep:reversed
      interface DeepMockInterface {
        B: string
        A: string
      }
      `,
      filename: getFilename('main.ts'),
    },
    {
      code: `
      // @sort-keys:deep:reversed
      interface DeepMockInterface {
        A: { a: string, b: string, }
      }
      `,
      errors: [{ messageId: HAS_UNSORTED_KEYS_MESSAGE_ID, type: AST_NODE_TYPES.TSTypeLiteral }],
      output: `
      // @sort-keys:deep:reversed
      interface DeepMockInterface {
        A: { b: string, a: string, }
      }
      `,
      filename: getFilename('main.ts'),
    },
    {
      code: `
      // @sort-keys:deep(2):reversed
      interface DeepMockInterface {
        A: { a: string, b: string, }
      }
      `,
      errors: [{ messageId: HAS_UNSORTED_KEYS_MESSAGE_ID, type: AST_NODE_TYPES.TSTypeLiteral }],
      output: `
      // @sort-keys:deep(2):reversed
      interface DeepMockInterface {
        A: { b: string, a: string, }
      }
      `,
      filename: getFilename('main.ts'),
    },
    {
      code: `
      // @sort-keys:deep:reversed
      interface DeepMockInterface {
        A1: {
          A2: {
            a: string,
            b: string,
          }
        }
      }
      `,
      errors: [{ messageId: HAS_UNSORTED_KEYS_MESSAGE_ID, type: AST_NODE_TYPES.TSTypeLiteral }],
      output: `
      // @sort-keys:deep:reversed
      interface DeepMockInterface {
        A1: {
          A2: {
            b: string,
            a: string,
          }
        }
      }
      `,
      filename: getFilename('main.ts'),
    },
    {
      code: `
      // @sort-keys:deep:reversed
      const object = {
        b: {
          /**
           * Inner first
           */
          x: 1,
          /**
           * Inner second
           */
          y: 2
        },
        /**
         * Outer first
         */
        a: 3
      }`,
      errors: [{ messageId: HAS_UNSORTED_KEYS_MESSAGE_ID, type: AST_NODE_TYPES.ObjectExpression }],
      output: `
      // @sort-keys:deep:reversed
      const object = {
        b: {
          /**
           * Inner second
           */
          y: 2,
          /**
           * Inner first
           */
          x: 1
        },
        /**
         * Outer first
         */
        a: 3
      }`,
      filename: getFilename('main.ts'),
    },
    {
      code: `
      // @sort-keys:deep:reversed
      const object = {
        /**
         * Outer first
         */
        a: 3,
        b: {
          /**
           * Inner second
           */
          y: 2,
          /**
           * Inner first
           */
          x: 1
        }
      }`,
      errors: [{ messageId: HAS_UNSORTED_KEYS_MESSAGE_ID, type: AST_NODE_TYPES.ObjectExpression }],
      output: `
      // @sort-keys:deep:reversed
      const object = {
        b: {
          /**
           * Inner second
           */
          y: 2,
          /**
           * Inner first
           */
          x: 1
        },
        /**
         * Outer first
         */
        a: 3
      }`,
      filename: getFilename('main.ts'),
    },
  ],
})
