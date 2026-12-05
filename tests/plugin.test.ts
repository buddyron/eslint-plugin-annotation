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

  it.each([
    ['ESLint 10', Linter],
    ['ESLint 9', LinterV9],
  ])('%s: the recommended flat config fixes every annotation', (_, LinterClass) => {
    const linter = new LinterClass({ configType: 'flat' })
    const config = [{ files: ['**/*.ts'], languageOptions: { parser } }, plugin.configs.recommended]

    const { output, messages } = linter.verifyAndFix(code, config, 'main.ts')

    expect(output).toBe(fixed)
    expect(messages.map((message: Linter.LintMessage) => message.ruleId)).toEqual(['annotation/format-date'])
  })

  it('ESLint 8.57: the recommended-legacy config fixes every annotation', async () => {
    const eslint = new ESLintV8({
      cwd: __dirname,
      useEslintrc: false,
      fix: true,
      plugins: { annotation: plugin },
      overrideConfig: { ...plugin.configs['recommended-legacy'], parser: require.resolve('@typescript-eslint/parser') },
    })

    const [result] = await eslint.lintText(code, { filePath: path.join(__dirname, 'main.ts') })

    expect(result.output).toBe(fixed)
    expect(result.messages.map((message: Linter.LintMessage) => message.ruleId)).toEqual(['annotation/format-date'])
  })
})
