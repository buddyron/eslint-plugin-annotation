import rule, { HAS_UNSORTED_KEYS_MESSAGE_ID } from '../src/rules/sort'
import { getFilename, ruleTester } from './ruleTester'

const filename = getFilename('main.ts')
const errors = [{ messageId: HAS_UNSORTED_KEYS_MESSAGE_ID } as const]

ruleTester.run('sort - natural, ignore-case and by', rule, {
  valid: [
    { code: "// @sort:natural\nconst a = ['item1', 'item2', 'item10']", filename },
    { code: "// @sort\nconst a = ['item1', 'item10', 'item2']", filename },
    { code: "// @sort:ignore-case\nconst a = ['apple', 'Banana', 'cherry']", filename },
    { code: "// @sort:natural:ignore-case\nconst a = ['ITEM1', 'item2', 'Item10']", filename },
    { code: '// @sort(by=id)\nconst a = [{ id: 1 }, { id: 2 }, { id: 10 }]', filename },
    { code: "// @sort(by=user.name)\nconst a = [{ user: { name: 'a' } }, { user: { name: 'b' } }]", filename },
    { code: "// @sort(by=id)\nconst a = [{ id: 1 }, { name: 'no id' }, { name: 'also none' }]", filename },
    { code: "// @sort(by=id):reversed\nconst a = [{ id: 2 }, { id: 1 }, { name: 'no id' }]", filename },
    // Leaves an array with a hole alone
    { code: '// @sort(by=id)\nconst a = [{ id: 2 }, , { id: 1 }]', filename },
  ],
  invalid: [
    {
      // Negative numbers are numbers, and an element moves with its parentheses
      code: '// @sort\nconst a = [2, -1, 1, -10, (c, d), -2n, 1n]',
      output: '// @sort\nconst a = [-10, -1, 1, 2, -2n, 1n, (c, d)]',
      errors,
      filename,
    },
    {
      // Kinds other than literals, identifiers and member expressions order by their text
      code: '// @sort\nconst a = [f(), { x: 1 }, [1], b.c, b]',
      output: '// @sort\nconst a = [b, b.c, [1], f(), { x: 1 }]',
      errors,
      filename,
    },
    {
      code: '// @sort :reversed\nconst a = [1, 2]',
      output: '// @sort :reversed\nconst a = [2, 1]',
      errors,
      filename,
    },
    {
      code: "// @sort:natural\nconst a = ['item10', 'item2', 'item1']",
      output: "// @sort:natural\nconst a = ['item1', 'item2', 'item10']",
      errors,
      filename,
    },
    {
      code: "// @sort\nconst a = ['item2', 'item10']",
      output: "// @sort\nconst a = ['item10', 'item2']",
      errors,
      filename,
    },
    {
      code: "// @sort:natural:reversed\nconst a = ['item2', 'item10', 'item1']",
      output: "// @sort:natural:reversed\nconst a = ['item10', 'item2', 'item1']",
      errors,
      filename,
    },
    {
      code: "// @sort:ignore-case\nconst a = ['b', 'A', 'C']",
      output: "// @sort:ignore-case\nconst a = ['A', 'b', 'C']",
      errors,
      filename,
    },
    {
      code: "// @sort\nconst a = ['b', 'A', 'C']",
      output: "// @sort\nconst a = ['A', 'C', 'b']",
      errors,
      filename,
    },
    {
      code: '// @sort:ignore-case\nconst a = [beta, Alpha, gamma]',
      output: '// @sort:ignore-case\nconst a = [Alpha, beta, gamma]',
      errors,
      filename,
    },
    {
      code: [
        '// @sort(by=id)',
        'const users = [',
        "  { id: 3, name: 'c' },",
        "  { id: 1, name: 'a' },",
        "  { id: 2, name: 'b' },",
        ']',
      ].join('\n'),
      output: [
        '// @sort(by=id)',
        'const users = [',
        "  { id: 1, name: 'a' },",
        "  { id: 2, name: 'b' },",
        "  { id: 3, name: 'c' },",
        ']',
      ].join('\n'),
      errors,
      filename,
    },
    {
      code: "// @sort(by=id)\nconst a = [{ name: 'no id' }, { id: 2 }, { id: 1 }]",
      output: "// @sort(by=id)\nconst a = [{ id: 1 }, { id: 2 }, { name: 'no id' }]",
      errors,
      filename,
    },
    {
      code: "// @sort(by=id):reversed\nconst a = [{ name: 'no id' }, { id: 1 }, { id: 2 }]",
      output: "// @sort(by=id):reversed\nconst a = [{ id: 2 }, { id: 1 }, { name: 'no id' }]",
      errors,
      filename,
    },
    {
      code: "// @sort(by=code):natural\nconst a = [{ code: 'a10' }, { code: 'a2' }]",
      output: "// @sort(by=code):natural\nconst a = [{ code: 'a2' }, { code: 'a10' }]",
      errors,
      filename,
    },
    {
      code: "// @sort(by=user.name)\nconst a = [{ user: { name: 'b' } }, { user: { name: 'a' } }]",
      output: "// @sort(by=user.name)\nconst a = [{ user: { name: 'a' } }, { user: { name: 'b' } }]",
      errors,
      filename,
    },
    {
      // Sorted by the nested value, not by the text of the objects around it
      code: "// @sort(by=user.name)\nconst a = [{ user: { id: 1, name: 'b' } }, { user: { id: 2, name: 'a' } }]",
      output: "// @sort(by=user.name)\nconst a = [{ user: { id: 2, name: 'a' } }, { user: { id: 1, name: 'b' } }]",
      errors,
      filename,
    },
    {
      // Quoted keys count; a computed key does not
      code: '// @sort(by=id)\nconst a = [{ [id]: 0 }, { \'id\': 2 }, { "id": 1 }]',
      output: '// @sort(by=id)\nconst a = [{ "id": 1 }, { \'id\': 2 }, { [id]: 0 }]',
      errors,
      filename,
    },
    {
      // The value is compared as @sort compares values: literals by value, then identifiers by name
      code: "// @sort(by=rank)\nconst a = [{ rank: HIGH }, { rank: 10 }, { rank: 9 }, { rank: 'x' }]",
      output: "// @sort(by=rank)\nconst a = [{ rank: 9 }, { rank: 10 }, { rank: 'x' }, { rank: HIGH }]",
      errors,
      filename,
    },
  ],
})
