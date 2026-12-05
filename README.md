# eslint-plugin-annotation
[![NPM version][npm-image]][npm-url] [![Build Status][build-image]][build-url]

An ESLint plugin that collects rules to exceptionally validate and autocorrect code with annotations in comments. 


| `annotation/sort` | `annotation/sort-keys` 
|---|---|
| ![sort](https://user-images.githubusercontent.com/47266692/228701112-0db47098-7eea-4ba9-953c-a38fb82f69d8.gif) | ![sort-keys](https://user-images.githubusercontent.com/47266692/228700878-75c1ee11-3e4d-4668-aa60-fcc65ea4d519.gif) |

# Installation
You’ll first need to install ESLint:
```
npm i eslint --save-dev
```

Next, install `eslint-plugin-annotation`:
```
npm i eslint-plugin-annotation --save-dev
```

# Usage
ESLint 9 and 10 (flat config, `eslint.config.mjs`), with every rule on:
```javascript
import annotation from 'eslint-plugin-annotation'
import tsParser from '@typescript-eslint/parser'

export default [
  { files: ['**/*.ts', '**/*.tsx'], languageOptions: { parser: tsParser } },
  annotation.configs.recommended,
]
```

Or pick the rules yourself:
```javascript
export default [
  {
    plugins: { annotation },
    rules: {
      'annotation/format-date': 'error',
      'annotation/sort-keys': 'error',
      'annotation/sort': 'error',
      'annotation/unique': 'error',
    },
  },
]
```

ESLint 8.57 (`.eslintrc`):
```javascript
{
  "parser": "@typescript-eslint/parser",
  "extends": ["plugin:annotation/recommended-legacy"]
}
```

The rules read TypeScript syntax (interfaces, enums, unions, type literals), so lint `.ts` files with `@typescript-eslint/parser`.

An annotation applies to what starts on the next line. Options follow its name, joined by `:` (`// @sort:natural:reversed`), and end at the first space, so a note can follow them.

# Supported Rules
| Rule | Description | Autofix |
|---|---|---|
| [`format-date`](https://github.com/buddyron/eslint-plugin-annotation/blob/master/documents/format-date.md) | Ensure dates in strings match the specified `@format-date` annotation | ❌ |
| [`sort-keys`](https://github.com/buddyron/eslint-plugin-annotation/blob/master/documents/sort-keys.md) | Sort the keys of an object, interface, type, enum or class under a `@sort-keys` annotation | ✔️ |
| [`sort`](https://github.com/buddyron/eslint-plugin-annotation/blob/master/documents/sort.md) | Sort array values or union members under a `@sort` annotation | ✔️ |
| [`unique`](https://github.com/buddyron/eslint-plugin-annotation/blob/master/documents/unique.md) | Ensure array values are unique if annotated with `@unique` | ✔️ |

# License
BSD License


[npm-image]: https://img.shields.io/npm/v/eslint-plugin-annotation.svg
[npm-url]: https://npmjs.org/package/eslint-plugin-annotation

[build-image]: https://img.shields.io/github/actions/workflow/status/buddyron/eslint-plugin-annotation/ci.yml?branch=master
[build-url]: https://github.com/buddyron/eslint-plugin-annotation/actions/workflows/ci.yml
