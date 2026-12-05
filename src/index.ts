import { TSESLint } from '@typescript-eslint/utils'

import formatDate from './rules/format-date'
import sort from './rules/sort'
import sortKeys from './rules/sort-keys'
import unique from './rules/unique'

const { name, version } = require('../package.json') as { name: string; version: string }

const recommendedRules: TSESLint.Linter.RulesRecord = {
  'annotation/format-date': 'error',
  'annotation/sort': 'error',
  'annotation/sort-keys': 'error',
  'annotation/unique': 'error',
}

const plugin = {
  meta: { name, version },
  rules: {
    'format-date': formatDate,
    sort: sort,
    'sort-keys': sortKeys,
    unique: unique,
  },
  configs: {} as {
    recommended: TSESLint.FlatConfig.Config
    'recommended-legacy': TSESLint.ClassicConfig.Config
  },
}

// A flat config names the plugin object itself, so it is added once the object exists.
plugin.configs.recommended = {
  name: 'annotation/recommended',
  plugins: { annotation: plugin as unknown as TSESLint.FlatConfig.Plugin },
  rules: recommendedRules,
}
plugin.configs['recommended-legacy'] = {
  plugins: ['annotation'],
  rules: recommendedRules,
}

export = plugin
