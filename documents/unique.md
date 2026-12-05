# eslint-plugin-annotation/unique
Ensure array values are unique if annotated with `@unique`

## Annotation options
* `@unique` : Ensure all values in the array are unique

The autofix removes each repeated value where it is and keeps the rest of the array as written: a value on a line of its own goes with that line (its comma and a comment after it), any other with the comma before it. A literal compares by value, so `'a'` and `"a"`, or `1` and `1.0`, are the same value.

```javascript
// @unique
const ids = [
  'a', // first
  'b',
  'a', // removed by the autofix, with this comment
]
```

### Lint Success Case
```javascript
// @unique
const ids = [1, 2, 3, 4, 5];

// @unique
const names = ["Alice", "Bob", "Charlie"];
```

### Lint Failure Case
```javascript
// @unique
const ids = [1, 2, 2, 4, 5];

// @unique
const names = ["Alice", "Bob", "Alice"];
```

### My best case to use this rule that :
If you frequently work with arrays that require unique values, using this rule can help enforce uniqueness across your codebase.

```javascript
// @unique
const userIds = [101, 102, 103, 104];

// @unique
const userNames = ["John", "Doe", "Jane", "Smith"];
```
Ensuring all values in the array are unique can help avoid issues with duplicate entries in your application.
