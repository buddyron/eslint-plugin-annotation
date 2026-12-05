import formatDate from './rules/format-date'
import sort from './rules/sort'
import sortKeys from './rules/sort-keys'
import unique from './rules/unique'

const { name, version } = require('../package.json') as { name: string; version: string }

export = {
  meta: { name, version },
  rules: {
    'format-date': formatDate,
    sort: sort,
    'sort-keys': sortKeys,
    unique: unique,
  },
}
