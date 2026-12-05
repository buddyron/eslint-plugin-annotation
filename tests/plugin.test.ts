import { Linter } from 'eslint'

import plugin from '../src'

// Runs the plugin through ESLint's own Linter with a flat config, the way a project on ESLint 9 or 10 loads it.
describe('plugin', () => {
  const linter = new Linter({ configType: 'flat' })
  const config: Linter.Config[] = [
    {
      files: ['**/*.ts'],
      languageOptions: { parser: require('@typescript-eslint/parser') },
      plugins: { annotation: plugin as never },
      rules: {
        'annotation/format-date': 'error',
        'annotation/sort': 'error',
        'annotation/sort-keys': 'error',
        'annotation/unique': 'error',
      },
    },
  ]

  it('names itself for the config cache', () => {
    expect(plugin.meta.name).toBe('eslint-plugin-annotation')
    expect(plugin.meta.version).toMatch(/^\d+\.\d+\.\d+/)
  })

  it('fixes every annotation in one file', () => {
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

    const { output, messages } = linter.verifyAndFix(code, config, 'main.ts')

    expect(output).toBe(
      [
        '// @sort',
        'const ids = [1, 2, 3]',
        '// @sort-keys',
        'const user = { age: 2, name: 1 }',
        '// @unique',
        'const tags = [1]',
        '// @format-date(yyyy-MM-dd)',
        "const day = '2024/01/01'",
        '',
      ].join('\n'),
    )
    expect(messages.map((message) => message.ruleId)).toEqual(['annotation/format-date'])
  })
})
