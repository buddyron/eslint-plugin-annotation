import path from 'path'

import { Linter } from 'eslint'

import plugin from '../src'

// The plugin as ESLint 8.57, 9 and 10 load it: each version's own package, the shipped configs, autofix on.
const parser = require('@typescript-eslint/parser')
const { ESLint: ESLintV8 } = require('eslint-v8')
const { Linter: LinterV9 } = require('eslint-v9')

const code = [
  '// @sort',
  'const ids = [3, 1, 2]',
  '// @sort-keys',
  'const user = { name: 1, age: 2 }',
  '// @unique',
  'const tags = [1, 1]',
  '// @format-date(yyyy-MM-dd)',
  "const day = '2024/01/01'",
  '',
].join('\n')

const fixed = [
  '// @sort',
  'const ids = [1, 2, 3]',
  '// @sort-keys',
  'const user = { age: 2, name: 1 }',
  '// @unique',
  'const tags = [1]',
  '// @format-date(yyyy-MM-dd)',
  "const day = '2024/01/01'",
  '',
].join('\n')

// Every kind of node the rules visit, without an annotation: each rule walks up to the Program node,
// whose parent is null in a real ESLint run (RuleTester leaves it undefined).
const unannotated = [
  'declare const jest: { mock: (path: string) => void }',
  'function f(options: { b: 1; a: 2 }, kind: "b" | "a"): void {}',
  'f({ b: 1, a: 2 }, "b")',
  'interface I { b: 1; a: 2 }',
  'type T = { b: { d: 1; c: 2 } }',
  'enum E { B, A }',
  'class C { b() {} a() {} }',
  'export default class { b() {} a() {} }',
  'const list = [[2, 1], [1, 1]]',
  '',
].join('\n')

const features = [
  '// @sort(by=id):natural',
  "const rows = [{ id: 'r10' }, { id: 'r2' }]",
  '// @sort',
  "type Status = 'b' | 'a'",
  '// @sort-keys',
  'class Account {',
  '  balance = 0',
  '  b() {}',
  '  constructor() {}',
  '  a() {}',
  '}',
  '// @unique',
  'const tags = [',
  "  'a', // first",
  "  'a', // again",
  ']',
  '',
].join('\n')

const featuresFixed = [
  '// @sort(by=id):natural',
  "const rows = [{ id: 'r2' }, { id: 'r10' }]",
  '// @sort',
  "type Status = 'a' | 'b'",
  '// @sort-keys',
  'class Account {',
  '  balance = 0',
  '  a() {}',
  '  constructor() {}',
  '  b() {}',
  '}',
  '// @unique',
  'const tags = [',
  "  'a', // first",
  ']',
  '',
].join('\n')

const ruleIds = Object.keys(plugin.rules).map((name) => `annotation/${name}`)

describe('plugin', () => {
  it('names itself for the config cache', () => {
    expect(plugin.meta.name).toBe('eslint-plugin-annotation')
    expect(plugin.meta.version).toBe(require('../package.json').version)
  })

  it('turns every rule on as an error in both shipped configs', () => {
    for (const config of [plugin.configs.recommended, plugin.configs['recommended-legacy']]) {
      expect(Object.keys(config.rules ?? {}).sort()).toEqual([...ruleIds].sort())
      expect(new Set(Object.values(config.rules ?? {}))).toEqual(new Set(['error']))
    }
    expect(plugin.configs.recommended.plugins?.annotation).toBe(plugin)
    expect(plugin.configs['recommended-legacy'].plugins).toEqual(['annotation'])
  })

  type Lint = (text: string) => Promise<{ output: string; ruleIds: (string | null)[] }>

  const flat =
    (LinterClass: typeof Linter): Lint =>
    async (text) => {
      const linter = new LinterClass({ configType: 'flat' })
      const config = [
        { files: ['**/*.ts'], languageOptions: { parser } },
        plugin.configs.recommended,
      ] as Linter.Config[]
      const { output, messages } = linter.verifyAndFix(text, config, 'main.ts')
      return { output, ruleIds: messages.map((message: Linter.LintMessage) => message.ruleId) }
    }

  const eslintrc: Lint = async (text) => {
    const eslint = new ESLintV8({
      cwd: __dirname,
      useEslintrc: false,
      fix: true,
      plugins: { annotation: plugin },
      overrideConfig: { ...plugin.configs['recommended-legacy'], parser: require.resolve('@typescript-eslint/parser') },
    })
    const [result] = await eslint.lintText(text, { filePath: path.join(__dirname, 'main.ts') })
    return {
      output: result.output ?? text,
      ruleIds: result.messages.map((message: Linter.LintMessage) => message.ruleId),
    }
  }

  describe.each([
    ['ESLint 10, recommended', flat(Linter)],
    ['ESLint 9, recommended', flat(LinterV9)],
    ['ESLint 8.57, recommended-legacy', eslintrc],
  ])('%s', (_, lint) => {
    it('fixes every annotation', async () => {
      expect(await lint(code)).toEqual({ output: fixed, ruleIds: ['annotation/format-date'] })
    })

    it('fixes the options, unions, classes and duplicates', async () => {
      expect(await lint(features)).toEqual({ output: featuresFixed, ruleIds: [] })
    })

    it('leaves code without annotations alone, and does not crash on it', async () => {
      expect(await lint(unannotated)).toEqual({ output: unannotated, ruleIds: [] })
    })
  })
})
