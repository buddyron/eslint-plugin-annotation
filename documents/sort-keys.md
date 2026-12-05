# eslint-plugin-annotation/sort-keys
Sort the keys of an object, interface, type, enum or class if has `@sort-keys` annotation

## Annotation options
* `:reversed` : Use this option to sort in reverse
* `:natural` : Order digit runs by number, so `item2` comes before `item10`
* `:ignore-case` : Ignore upper and lower case
* `:deep` : Use this option to sort by more than one depth
  * `:deep` : By default, it sorts by depth regardless.
  * `:deep(2)` : If you want to sort only to a certain depth, you need to include a depth value.

## What stays in place
* In an object, a spread (`...rest`) stays, and keys sort on each side of it without crossing it: the spread may override the keys before it.
* In an interface or type, an index, call or construct signature stays; properties and methods sort around it.
* In a class, methods and fields without an initializer sort. A constructor, a static block, a field with an initializer, a computed key, and a member with a decorator on it or on its parameters stay where they are, so initializers, decorators and key expressions run in the same order.
* Keys order as quoted and number keys (`['d']` too), names, private names (`#name`), `[NAME]`, then `[obj.NAME]`; other computed keys of an object keep their order after them.

```typescript
// @sort-keys
class Account {
  balance = 0
  constructor() {}
  deposit() {}
  withdraw() {}
}
```

### Before apply annotation
```javascript
const nameToAgeMap = {
  Liam: 36,
  Noah: 21,
  Jackson: 15,
  Aiden: 62,
  Elijah: 17,
  Grayson: 27,
  Lucas: 43,
  Oliver: 52,
}
```

### After apply annotation (Autofix by lint)
```javascript
// @sort-keys
const nameToAgeMap = {
  Aiden: 62,
  Elijah: 17,
  Grayson: 27,
  Jackson: 15,
  Liam: 36,
  Lucas: 43,
  Noah: 21,
  Oliver: 52,
}
```

### My best case to use this rule that :
```javascript
// @sort-keys
const reducer = combineReducers({
  detail: detailReducer,
  like: likeReducer,
	user: userReducer,
})
```
If you use a lot of reducers of redux, it becomes difficult to manage, but if you apply it here, it can be simple.
