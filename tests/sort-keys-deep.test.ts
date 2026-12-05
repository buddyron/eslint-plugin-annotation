import { AST_NODE_TYPES } from '@typescript-eslint/utils'

import rule from '../src/rules/sort-keys'
import { getFilename, ruleTester } from './ruleTester'

ruleTester.run('sort-keys', rule, {
  valid: [
    {
      code: `
      // @sort-keys:deep
      const object = {
        A: string,
        B: string,
      }
      `,
      filename: getFilename('main.ts'),
    },
    {
      code: `
      // @sort-keys:deep
      const object = {
        A: { a: string, b: string, },
        B: string,
      }
      `,
      filename: getFilename('main.ts'),
    },
    {
      code: `
      // @sort-keys:deep(1)
      const object = {
        A: { b: string, a: string, },
        B: string,
      }
      `,
      filename: getFilename('main.ts'),
    },
    {
      code: `
      // @sort-keys:deep(2)
      const object = {
        A: { a: string, b: string, },
        B: string,
      }
      `,
      filename: getFilename('main.ts'),
    },
    {
      code: `
      // @sort-keys:deep
      interface DeepMockInterface {
        A: string
        B: string
      }
      `,
      filename: getFilename('main.ts'),
    },
    {
      code: `
      // @sort-keys:deep
      interface DeepMockInterface {
        A: { a: string, b: string, }
        B: string
      }
      `,
      filename: getFilename('main.ts'),
    },
    {
      code: `
      // @sort-keys:deep(1)
      interface DeepMockInterface {
        A: { b: string, a: string, }
        B: string
      }
      `,
      filename: getFilename('main.ts'),
    },
    {
      code: `
      // @sort-keys:deep(2)
      interface DeepMockInterface {
        A: { a: string, b: string, }
        B: string
      }
      `,
      filename: getFilename('main.ts'),
    },
  ],
  invalid: [
    {
      code: `
      // @sort-keys:deep
      const object = {
        B: string,
        A: string,
      }
      `,
      errors: [{ messageId: 'hasUnsortedKeys', type: AST_NODE_TYPES.ObjectExpression }],
      output: `
      // @sort-keys:deep
      const object = {
        A: string,
        B: string,
      }
      `,
      filename: getFilename('main.ts'),
    },
    {
      code: `
      // @sort-keys:deep
      const object = {
        A: { b: string, a: string, },
      }
      `,
      errors: [{ messageId: 'hasUnsortedKeys', type: AST_NODE_TYPES.ObjectExpression }],
      output: `
      // @sort-keys:deep
      const object = {
        A: { a: string, b: string, },
      }
      `,
      filename: getFilename('main.ts'),
    },
    {
      code: `
      // @sort-keys:deep(2)
      const object = {
        A: { b: string, a: string, },
      }
      `,
      errors: [{ messageId: 'hasUnsortedKeys', type: AST_NODE_TYPES.ObjectExpression }],
      output: `
      // @sort-keys:deep(2)
      const object = {
        A: { a: string, b: string, },
      }
      `,
      filename: getFilename('main.ts'),
    },
    {
      code: `
      // @sort-keys:deep
      const object = {
        A1: {
          A2: {
            b: string,
            a: string,
          },
        },
      }
      `,
      errors: [{ messageId: 'hasUnsortedKeys', type: AST_NODE_TYPES.ObjectExpression }],
      output: `
      // @sort-keys:deep
      const object = {
        A1: {
          A2: {
            a: string,
            b: string,
          },
        },
      }
      `,
      filename: getFilename('main.ts'),
    },
    {
      code: `
      // @sort-keys:deep
      interface DeepMockInterface {
        B: string
        A: string
      }
      `,
      errors: [{ messageId: 'hasUnsortedKeys', type: AST_NODE_TYPES.TSInterfaceBody }],
      output: `
      // @sort-keys:deep
      interface DeepMockInterface {
        A: string
        B: string
      }
      `,
      filename: getFilename('main.ts'),
    },
    {
      code: `
      // @sort-keys:deep
      interface DeepMockInterface {
        A: { b: string, a: string, }
      }
      `,
      errors: [{ messageId: 'hasUnsortedKeys', type: AST_NODE_TYPES.TSTypeLiteral }],
      output: `
      // @sort-keys:deep
      interface DeepMockInterface {
        A: { a: string, b: string, }
      }
      `,
      filename: getFilename('main.ts'),
    },
    {
      code: `
      // @sort-keys:deep(2)
      interface DeepMockInterface {
        A: { b: string, a: string, }
      }
      `,
      errors: [{ messageId: 'hasUnsortedKeys', type: AST_NODE_TYPES.TSTypeLiteral }],
      output: `
      // @sort-keys:deep(2)
      interface DeepMockInterface {
        A: { a: string, b: string, }
      }
      `,
      filename: getFilename('main.ts'),
    },
    {
      code: `
      // @sort-keys:deep
      interface DeepMockInterface {
        A1: {
          A2: {
            b: string,
            a: string,
          }
        }
      }
      `,
      errors: [{ messageId: 'hasUnsortedKeys', type: AST_NODE_TYPES.TSTypeLiteral }],
      output: `
      // @sort-keys:deep
      interface DeepMockInterface {
        A1: {
          A2: {
            a: string,
            b: string,
          }
        }
      }
      `,
      filename: getFilename('main.ts'),
    },
  ],
})
