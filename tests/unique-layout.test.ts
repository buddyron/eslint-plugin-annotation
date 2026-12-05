import rule, { DUPLICATE_VALUES_MESSAGE_ID } from '../src/rules/unique'
import { getFilename, ruleTester } from './ruleTester'

const filename = getFilename('main.ts')
const errors = [{ messageId: DUPLICATE_VALUES_MESSAGE_ID } as const]
const lines = (...text: string[]) => text.join('\n')

ruleTester.run('unique - keeps the layout', rule, {
  valid: [
    { code: "// @unique\nconst a = ['a', 'b']", filename },
    { code: "const a = ['a', 'a']", filename },
    // Holes are not values
    { code: '// @unique\nconst a = [1, , , 2]', filename },
    // Values that differ
    { code: "// @unique\nconst a = [1, '1', 1n, true, 'true', null, 'null']", filename },
    { code: '// @unique\nconst a = [/a/, /a/g]', filename },
  ],
  invalid: [
    {
      // A duplicate goes with its parentheses
      code: '// @unique\nconst a = [b, (b), 1, ((1))]',
      output: '// @unique\nconst a = [b, 1]',
      errors,
      filename,
    },
    {
      code: lines('// @unique', 'const a = [', '  b,', '  (b), // again', '  c,', ']'),
      output: lines('// @unique', 'const a = [', '  b,', '  c,', ']'),
      errors,
      filename,
    },
    {
      code: '// @unique\nconst a = [1, 2, 1, 3, 2]',
      output: '// @unique\nconst a = [1, 2, 3]',
      errors,
      filename,
    },
    {
      code: '// @unique\nconst a = [1, 1, 1]',
      output: '// @unique\nconst a = [1]',
      errors,
      filename,
    },
    {
      code: '// @unique\nconst a = [1, 2, 1,]',
      output: '// @unique\nconst a = [1, 2,]',
      errors,
      filename,
    },
    {
      // The same value written two ways
      code: '// @unique\nconst a = [\'a\', "a", 1, 1.0, 0x1]',
      output: "// @unique\nconst a = ['a', 1]",
      errors,
      filename,
    },
    {
      code: '// @unique\nconst a = [/a/g, /a/g, A.b, A.b, ...rest, ...rest]',
      output: '// @unique\nconst a = [/a/g, A.b, ...rest]',
      errors,
      filename,
    },
    {
      // The comma before the duplicate goes with it
      code: '// @unique\nconst a = [1, , 1]',
      output: '// @unique\nconst a = [1, ]',
      errors,
      filename,
    },
    {
      code: lines(
        '// @unique',
        'const ids = [',
        "  'a', // first",
        "  'b',",
        "  'a', // the same as the first",
        '  /* c */',
        "  'c',",
        ']',
      ),
      output: lines('// @unique', 'const ids = [', "  'a', // first", "  'b',", '  /* c */', "  'c',", ']'),
      errors,
      filename,
    },
    {
      code: lines('// @unique', 'const ids = [', "  'a',", "  'b',", "  'a',", "  'b',", ']'),
      output: lines('// @unique', 'const ids = [', "  'a',", "  'b',", ']'),
      errors,
      filename,
    },
    {
      // The last element on its own line takes its line; the comma before it stays
      code: lines('// @unique', 'const ids = [', "  'a',", "  'a'", ']'),
      output: lines('// @unique', 'const ids = [', "  'a',", ']'),
      errors,
      filename,
    },
    {
      // An element starting its line shares it with the next one, so only it and the comma before it go
      code: lines('// @unique', 'const ids = [', "  'a',", "  'a', 'b',", ']'),
      output: lines('// @unique', 'const ids = [', "  'a', 'b',", ']'),
      errors,
      filename,
    },
    {
      // Two on one line inside a multi-line array
      code: lines('// @unique', 'const ids = [', "  'a', 'a',", "  'b',", ']'),
      output: lines('// @unique', 'const ids = [', "  'a',", "  'b',", ']'),
      errors,
      filename,
    },
    {
      code: lines('// @unique', 'const ids = [', '  {', '    id: 1,', '  },', '  {', '    id: 1,', '  },', ']'),
      output: lines('// @unique', 'const ids = [', '  {', '    id: 1,', '  },', ']'),
      errors,
      filename,
    },
    {
      // Windows line breaks
      code: "// @unique\r\nconst ids = [\r\n  'a',\r\n  'a',\r\n  'b',\r\n]",
      output: "// @unique\r\nconst ids = [\r\n  'a',\r\n  'b',\r\n]",
      errors,
      filename,
    },
  ],
})
