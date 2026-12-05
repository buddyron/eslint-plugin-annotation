import rule, { HAS_UNSORTED_KEYS_MESSAGE_ID } from '../src/rules/sort-keys'
import { getFilename, ruleTester } from './ruleTester'

const filename = getFilename('main.ts')
const errors = [{ messageId: HAS_UNSORTED_KEYS_MESSAGE_ID } as const]
const lines = (...text: string[]) => text.join('\n')

ruleTester.run('sort-keys - classes', rule, {
  valid: [
    { code: lines('// @sort-keys', 'class A {', '  a() {}', '  b() {}', '}'), filename },
    { code: lines('class A {', '  b() {}', '  a() {}', '}'), filename },
    // Fields with an initializer keep their order: one may read another
    { code: lines('// @sort-keys', 'class A {', '  b = 1', '  a = this.b', '}'), filename },
    { code: lines('// @sort-keys', 'class A {', '  constructor() {}', '  a() {}', '  b() {}', '}'), filename },
    { code: lines('// @sort-keys', 'class A {}'), filename },
    // Decorators and computed keys run when the class is defined, so their members keep their order
    {
      code: lines('// @sort-keys', 'class A {', '  @Column() name: string', '  @Column() email: string', '}'),
      filename,
    },
    { code: lines('// @sort-keys', 'class A {', "  [log('2')]() {}", "  [log('1')]() {}", '}'), filename },
    { code: lines('// @sort-keys', 'class A {', '  b(@Inject() x) {}', '  a(@Inject() y) {}', '}'), filename },
    // A nested class is not under the annotation
    {
      code: lines('// @sort-keys', 'class A {', '  a() {', '    return class { d() {} c() {} }', '  }', '}'),
      filename,
    },
  ],
  invalid: [
    {
      // Members sort around a decorated member and a computed key, which stay in their slots
      code: lines(
        '// @sort-keys',
        'class A {',
        '  #b() {}',
        '  @On() d() {}',
        '  [foo()]() {}',
        '  c() {}',
        '  #a() {}',
        '}',
      ),
      output: lines(
        '// @sort-keys',
        'class A {',
        '  c() {}',
        '  @On() d() {}',
        '  [foo()]() {}',
        '  #a() {}',
        '  #b() {}',
        '}',
      ),
      errors,
      filename,
    },
    {
      code: lines('// @sort-keys', 'class A {', '  b() {}', '  a() {}', '}'),
      output: lines('// @sort-keys', 'class A {', '  a() {}', '  b() {}', '}'),
      errors,
      filename,
    },
    {
      code: lines('// @sort-keys', 'export class A {', '  b() {}', '  a() {}', '}'),
      output: lines('// @sort-keys', 'export class A {', '  a() {}', '  b() {}', '}'),
      errors,
      filename,
    },
    {
      code: lines('// @sort-keys', 'const A = class {', '  b() {}', '  a() {}', '}'),
      output: lines('// @sort-keys', 'const A = class {', '  a() {}', '  b() {}', '}'),
      errors,
      filename,
    },
    {
      // Methods move around a constructor and an initialized field, which keep their places
      code: lines(
        '// @sort-keys',
        'class A {',
        '  d() {}',
        '  constructor() {}',
        '  x = 1',
        '  c() {}',
        '  b() {}',
        '}',
      ),
      output: lines(
        '// @sort-keys',
        'class A {',
        '  b() {}',
        '  constructor() {}',
        '  x = 1',
        '  c() {}',
        '  d() {}',
        '}',
      ),
      errors,
      filename,
    },
    {
      code: lines('// @sort-keys', 'class A {', '  b() {}', '  static {', '    init()', '  }', '  a() {}', '}'),
      output: lines('// @sort-keys', 'class A {', '  a() {}', '  static {', '    init()', '  }', '  b() {}', '}'),
      errors,
      filename,
    },
    {
      code: lines('// @sort-keys', 'class A {', '  b: string', '  a?: number', '}'),
      output: lines('// @sort-keys', 'class A {', '  a?: number', '  b: string', '}'),
      errors,
      filename,
    },
    {
      // A getter and its setter keep their order; public names come before private ones
      code: lines(
        '// @sort-keys',
        'class A {',
        '  #b() {}',
        '  get c() { return 1 }',
        '  set c(v) {}',
        '  #a() {}',
        '  static a() {}',
        '}',
      ),
      output: lines(
        '// @sort-keys',
        'class A {',
        '  static a() {}',
        '  get c() { return 1 }',
        '  set c(v) {}',
        '  #a() {}',
        '  #b() {}',
        '}',
      ),
      errors,
      filename,
    },
    {
      code: lines('// @sort-keys', 'abstract class A {', '  abstract b(): void', '  abstract a: string', '}'),
      output: lines('// @sort-keys', 'abstract class A {', '  abstract a: string', '  abstract b(): void', '}'),
      errors,
      filename,
    },
    {
      code: lines('// @sort-keys:reversed', 'class A {', '  a() {}', '  b() {}', '}'),
      output: lines('// @sort-keys:reversed', 'class A {', '  b() {}', '  a() {}', '}'),
      errors,
      filename,
    },
    {
      code: lines('// @sort-keys:natural', 'class A {', '  item10() {}', '  item2() {}', '}'),
      output: lines('// @sort-keys:natural', 'class A {', '  item2() {}', '  item10() {}', '}'),
      errors,
      filename,
    },
  ],
})

ruleTester.run('sort-keys - what stays in place', rule, {
  valid: [
    { code: '// @sort-keys\nconst o = { a: 1, ...rest, b: 2 }', filename },
    // Sorted on each side of the spread, though not across it
    { code: '// @sort-keys\nconst o = { c: 1, ...rest, a: 2 }', filename },
  ],
  invalid: [
    {
      // Keys sort on each side of a spread and never cross it: the spread may override the keys before it
      code: '// @sort-keys\nconst o = { b: 1, a: 2, ...rest, d: 1, c: 2 }',
      output: '// @sort-keys\nconst o = { a: 2, b: 1, ...rest, c: 2, d: 1 }',
      errors,
      filename,
    },
    {
      code: '// @sort-keys\nconst o = { ...rest, b: 1, a: 2 }',
      output: '// @sort-keys\nconst o = { ...rest, a: 2, b: 1 }',
      errors,
      filename,
    },
    {
      // An index signature stays; the keyed members sort around it, method signatures included
      code: lines(
        '// @sort-keys',
        'interface A {',
        '  c(): void',
        '  [key: string]: unknown',
        '  b: string',
        '  a: number',
        '}',
      ),
      output: lines(
        '// @sort-keys',
        'interface A {',
        '  a: number',
        '  [key: string]: unknown',
        '  b: string',
        '  c(): void',
        '}',
      ),
      errors,
      filename,
    },
    {
      code: '// @sort-keys:ignore-case\nconst o = { b: 1, C: 3, A: 2 }',
      output: '// @sort-keys:ignore-case\nconst o = { A: 2, b: 1, C: 3 }',
      errors,
      filename,
    },
  ],
})
