# eslint-plugin-annotation/sort
Sort array values or union members if has `@sort` annotation

## Annotation options
* `:reversed` : Sort in reverse
* `:natural` : Order digit runs by number, so `'item2'` comes before `'item10'`
* `:ignore-case` : Ignore upper and lower case
* `(by=key)` : Sort an array of objects by the value of `key`; a dotted path such as `(by=user.name)` reads a nested value. Objects without it stay last.

Literals sort by value: `null`, `false`, `true`, numbers (negative ones too), bigints, then strings. After them come identifiers, then member expressions, then anything else; each kind orders by its text.

A union is sorted when the annotation sits above it where it starts a line, or above the type alias, property, variable or parameter whose whole type it is; a parameter counts only on a line of its own. So `@sort` above a function sorts none of its parameters, and above `items: string[] | null = ['b', 'a']` it sorts both the array and the union.

```javascript
// @sort(by=id)
const users = [
  { id: 1, name: 'Aiden' },
  { id: 2, name: 'Liam' },
]

// @sort:natural
const versions = ['v1.2.0', 'v1.9.0', 'v1.10.0']

// @sort
type Status = 'active' | 'done' | 'pending'

interface Task {
  // @sort
  priority: 'high' | 'low' | 'medium'
}
```

### Before apply annotation
```javascript
const names = [
  'Liam',
  'Noah',
  'Jackson',
  'Aiden',
  'Elijah',
  'Grayson',
  'Lucas',
  'Oliver',
]
```

### After apply annotation (Autofix by lint)
```javascript
// @sort
const names = [
  'Aiden',
  'Elijah',
  'Grayson',
  'Jackson',
  'Liam',
  'Lucas',
  'Noah',
  'Oliver',
 ]
```

### My best case to use this rule that :
```
// @sort
const adminIds = [
  'Asher',
	'Heather',
  'James',
  'Luca',
  'Ron',
  'Zinna',
]
```
If array's values are irrelevant even if the order is changed, this rule can make it clear
