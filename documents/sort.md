# eslint-plugin-annotation/sort
Sort array values or union members if has `@sort` annotation

## Annotation options
* `:reversed` : Sort in reverse
* `:natural` : Order digit runs by number, so `'item2'` comes before `'item10'`
* `:ignore-case` : Ignore upper and lower case
* `(by=key)` : Sort an array of objects by the value of `key`; a dotted path such as `(by=user.name)` reads a nested value. Objects without it stay last.

Literals sort by value (`false`, `true`, numbers, then strings), then identifiers, then member expressions, then the rest by text.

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
