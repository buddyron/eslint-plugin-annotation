import rule, { HAS_UNSORTED_KEYS_MESSAGE_ID } from '../src/rules/sort'
import { getFilename, ruleTester } from './ruleTester'

const filename = getFilename('main.ts')
const errors = [{ messageId: HAS_UNSORTED_KEYS_MESSAGE_ID } as const]

ruleTester.run('sort - union types', rule, {
  valid: [
    { code: "// @sort\ntype A = 'a' | 'b' | 'c'", filename },
    { code: "type A = 'b' | 'a'", filename },
    { code: "// @sort-keys\ntype A = 'b' | 'a'", filename },
    { code: '// @sort\ntype A = 1 | 2 | 10', filename },
    { code: "// @sort:reversed\ntype A = 'c' | 'b' | 'a'", filename },
    // A union on a later line is not under the annotation
    { code: "// @sort\ntype A = {\n  x: 'b' | 'a'\n}", filename },
    // `@sort` above an array or a function is about the array, not the unions in its type or parameters
    { code: "// @sort\nconst roles: Array<'b' | 'a'> = ['x', 'y']", filename },
    { code: "// @sort\nfunction f(x: 'b' | 'a'): 'd' | 'c' { return 'c' }", filename },
    { code: "// @sort\ntype A = Array<'b' | 'a'>", filename },
    { code: '// @sort\ntype A = -2 | -1 | 1 | 2', filename },
    // A parameter on the function's line belongs to the function, and a union mid-line is not the annotated one
    { code: "// @sort\nconst f = (x: 'b' | 'a') => x", filename },
    { code: "const v =\n  // @sort\n  y as 'b' | 'a'", filename },
  ],
  invalid: [
    {
      code: "type A =\n  // @sort\n  | 'b'\n  | 'a'",
      output: "type A =\n  // @sort\n  | 'a'\n  | 'b'",
      errors,
      filename,
    },
    {
      code: "type A =\n  // @sort\n  'b' | 'a'",
      output: "type A =\n  // @sort\n  'a' | 'b'",
      errors,
      filename,
    },
    {
      code: "// @sort\nlet x: 'b' | 'a'",
      output: "// @sort\nlet x: 'a' | 'b'",
      errors,
      filename,
    },
    {
      code: "// @sort\nexport const x: 'b' | 'a' = 'a'",
      output: "// @sort\nexport const x: 'a' | 'b' = 'a'",
      errors,
      filename,
    },
    {
      code: "type T = {\n  // @sort\n  [k: string]: 'b' | 'a'\n}",
      output: "type T = {\n  // @sort\n  [k: string]: 'a' | 'b'\n}",
      errors,
      filename,
    },
    {
      code: "abstract class A {\n  // @sort\n  abstract x: 'b' | 'a'\n}",
      output: "abstract class A {\n  // @sort\n  abstract x: 'a' | 'b'\n}",
      errors,
      filename,
    },
    {
      code: "class A {\n  // @sort\n  accessor x: 'b' | 'a' = 'a'\n}",
      output: "class A {\n  // @sort\n  accessor x: 'a' | 'b' = 'a'\n}",
      errors,
      filename,
    },
    {
      code: "class A {\n  constructor(\n    // @sort\n    private x: 'b' | 'a',\n  ) {}\n}",
      output: "class A {\n  constructor(\n    // @sort\n    private x: 'a' | 'b',\n  ) {}\n}",
      errors,
      filename,
    },
    {
      code: "// @sort\ntype A = 'b' | 'c' | 'a'",
      output: "// @sort\ntype A = 'a' | 'b' | 'c'",
      errors,
      filename,
    },
    {
      code: "// @sort\nexport type A = 'b' | 'a'",
      output: "// @sort\nexport type A = 'a' | 'b'",
      errors,
      filename,
    },
    {
      code: ['// @sort', 'type Status =', "  | 'pending'", "  | 'done'", "  | 'active'"].join('\n'),
      output: ['// @sort', 'type Status =', "  | 'active'", "  | 'done'", "  | 'pending'"].join('\n'),
      errors,
      filename,
    },
    {
      code: '// @sort\ntype A = 10 | 2 | 1',
      output: '// @sort\ntype A = 1 | 2 | 10',
      errors,
      filename,
    },
    {
      // Literal types first by value, then other types by text
      code: "// @sort\ntype A = Zebra | 'b' | Apple | 1",
      output: "// @sort\ntype A = 1 | 'b' | Apple | Zebra",
      errors,
      filename,
    },
    {
      code: "// @sort:natural\ntype A = 'v10' | 'v2'",
      output: "// @sort:natural\ntype A = 'v2' | 'v10'",
      errors,
      filename,
    },
    {
      code: "// @sort:reversed\ntype A = 'a' | 'c' | 'b'",
      output: "// @sort:reversed\ntype A = 'c' | 'b' | 'a'",
      errors,
      filename,
    },
    {
      code: "interface A {\n  // @sort\n  status: 'b' | 'a'\n}",
      output: "interface A {\n  // @sort\n  status: 'a' | 'b'\n}",
      errors,
      filename,
    },
    {
      code: "class A {\n  // @sort\n  status: 'b' | 'a' = 'a'\n}",
      output: "class A {\n  // @sort\n  status: 'a' | 'b' = 'a'\n}",
      errors,
      filename,
    },
    {
      // A member moves with its parentheses, so the type stays the same
      code: '// @sort\ntype A = string | (() => void)',
      output: '// @sort\ntype A = (() => void) | string',
      errors,
      filename,
    },
    {
      code: "// @sort\ntype A = string | ((T extends U ? 'x' : 'y'))",
      output: "// @sort\ntype A = ((T extends U ? 'x' : 'y')) | string",
      errors,
      filename,
    },
    {
      code: "// @sort\ntype A = ('b') | 'a'",
      output: "// @sort\ntype A = 'a' | ('b')",
      errors,
      filename,
    },
    {
      code: '// @sort\ntype A = 2 | -1 | 1 | -10',
      output: '// @sort\ntype A = -10 | -1 | 1 | 2',
      errors,
      filename,
    },
    {
      code: "function f(\n  // @sort\n  x: 'b' | 'a',\n) {}",
      output: "function f(\n  // @sort\n  x: 'a' | 'b',\n) {}",
      errors,
      filename,
    },
  ],
})
