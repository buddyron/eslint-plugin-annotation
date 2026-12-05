import { AST_NODE_TYPES, TSESLint, TSESTree } from '@typescript-eslint/utils'

type LiteralType = string | number | bigint | boolean | RegExp | null

// A key-value property of an object literal (a spread is the other kind of element)
export type ObjectProperty = Exclude<TSESTree.ObjectLiteralElement, TSESTree.SpreadElement>

export interface SortOptions {
  isReversed: boolean
  isNatural: boolean
  isIgnoreCase: boolean
}

type Comparer<T> = (l: T, r: T) => number

const AST_NODE_TYPE_ORDERS = [AST_NODE_TYPES.Literal, AST_NODE_TYPES.Identifier, AST_NODE_TYPES.MemberExpression]
const LITERAL_TYPE_ORDERS = ['null', 'boolean', 'number', 'bigint', 'string']

export const getAstNodeTypeOrder = (type: AST_NODE_TYPES) =>
  AST_NODE_TYPE_ORDERS.includes(type) ? AST_NODE_TYPE_ORDERS.indexOf(type) : AST_NODE_TYPE_ORDERS.length

export const getLiteralTypeOrder = (
  type: 'null' | 'string' | 'number' | 'bigint' | 'boolean' | 'symbol' | 'undefined' | 'object' | 'function',
) => (LITERAL_TYPE_ORDERS.includes(type) ? LITERAL_TYPE_ORDERS.indexOf(type) : LITERAL_TYPE_ORDERS.length)

const compareByCodeUnit = (l: string, r: string) => (l === r ? 0 : l < r ? -1 : 1)

// Compares digit runs by their number, so 'item2' comes before 'item10'.
const compareNatural = (l: string, r: string) => {
  const lParts = l.match(/\d+|\D+/g) ?? []
  const rParts = r.match(/\d+|\D+/g) ?? []
  for (let index = 0; index < Math.min(lParts.length, rParts.length); index++) {
    const lPart = lParts[index]
    const rPart = rParts[index]
    if (/^\d/.test(lPart) && /^\d/.test(rPart)) {
      const lNumber = lPart.replace(/^0+(?=\d)/, '')
      const rNumber = rPart.replace(/^0+(?=\d)/, '')
      const result = lNumber.length - rNumber.length || compareByCodeUnit(lNumber, rNumber)
      if (result !== 0) {
        return result
      }
    } else if (lPart !== rPart) {
      return compareByCodeUnit(lPart, rPart)
    }
  }
  return lParts.length - rParts.length || compareByCodeUnit(l, r)
}

export const compareStrings = (l: string, r: string, { isNatural, isIgnoreCase }: Omit<SortOptions, 'isReversed'>) => {
  const lText = isIgnoreCase ? l.toLowerCase() : l
  const rText = isIgnoreCase ? r.toLowerCase() : r
  return isNatural ? compareNatural(lText, rText) : compareByCodeUnit(lText, rText)
}

const reverseIf = <T>(isReversed: boolean, comparer: Comparer<T>): Comparer<T> =>
  isReversed ? (l, r) => -comparer(l, r) : comparer

type KeyedNode = { key: TSESTree.Node; computed: boolean }

// `[obj.KEY]`: a member of a name, by a name
const getMemberKeyNames = (key: TSESTree.Node) =>
  key.type === AST_NODE_TYPES.MemberExpression &&
  !key.computed &&
  key.object.type === AST_NODE_TYPES.Identifier &&
  (key.property.type === AST_NODE_TYPES.Identifier || key.property.type === AST_NODE_TYPES.PrivateIdentifier)
    ? [key.object.name, key.property.name]
    : null

// Keys order by kind, then within a kind by value or name: quoted and number keys, names, private names,
// then computed keys: `[KEY]`, then `[obj.KEY]`. Any other computed key ties with the rest of its kind.
const KEY_KINDS = ['literal', 'name', 'private', 'computed name', 'computed member', 'other'] as const

const getKeyKind = ({ key, computed }: KeyedNode): (typeof KEY_KINDS)[number] => {
  switch (key.type) {
    case AST_NODE_TYPES.Literal:
      return 'literal'
    case AST_NODE_TYPES.Identifier:
      return computed ? 'computed name' : 'name'
    case AST_NODE_TYPES.PrivateIdentifier:
      return 'private'
    default:
      return getMemberKeyNames(key) ? 'computed member' : 'other'
  }
}

const compareKeys = (l: KeyedNode, r: KeyedNode, options: SortOptions) => {
  const kindOrder = KEY_KINDS.indexOf(getKeyKind(l)) - KEY_KINDS.indexOf(getKeyKind(r))
  if (kindOrder !== 0) {
    return kindOrder
  }
  if (l.key.type === AST_NODE_TYPES.Literal && r.key.type === AST_NODE_TYPES.Literal) {
    return compareLiterals(l.key.value, r.key.value, options)
  }
  if (
    (l.key.type === AST_NODE_TYPES.Identifier || l.key.type === AST_NODE_TYPES.PrivateIdentifier) &&
    (r.key.type === AST_NODE_TYPES.Identifier || r.key.type === AST_NODE_TYPES.PrivateIdentifier)
  ) {
    return compareStrings(l.key.name, r.key.name, options)
  }
  const lNames = getMemberKeyNames(l.key)
  const rNames = getMemberKeyNames(r.key)
  if (lNames && rNames) {
    return compareStrings(lNames[0], rNames[0], options) || compareStrings(lNames[1], rNames[1], options)
  }
  return 0
}

const compareLiterals = (l: LiteralType, r: LiteralType, options: SortOptions): number => {
  if (typeof l !== typeof r) {
    return getLiteralTypeOrder(typeof l) - getLiteralTypeOrder(typeof r)
  } else if (typeof l === 'boolean' && typeof r === 'boolean') {
    // False should be on the left
    return l === r ? 0 : r ? -1 : 1
  } else if (typeof l === 'number' && typeof r === 'number') {
    return l - r
  } else if (typeof l === 'bigint' && typeof r === 'bigint') {
    return l === r ? 0 : l < r ? -1 : 1
  } else if (typeof l === 'string' && typeof r === 'string') {
    return compareStrings(l, r, options)
  } else {
    // Do not compare RegExp type
    return 0
  }
}

const makeObjectPropertyComparer = (options: SortOptions) =>
  reverseIf<ObjectProperty>(options.isReversed, (l, r) => compareKeys(l, r, options))

const makeInterfacePropertyComparer = (options: SortOptions) =>
  reverseIf<TSESTree.TSPropertySignature | TSESTree.TSMethodSignature>(options.isReversed, (l, r) =>
    compareKeys(l, r, options),
  )

const makeClassMemberComparer = (options: SortOptions) =>
  reverseIf<
    | TSESTree.MethodDefinition
    | TSESTree.PropertyDefinition
    | TSESTree.TSAbstractMethodDefinition
    | TSESTree.TSAbstractPropertyDefinition
  >(options.isReversed, (l, r) => compareKeys(l, r, options))

// A literal's value; `-1` is a unary expression in the tree, and its value is a number too.
const getLiteralValue = (node: TSESTree.Node): { value: LiteralType } | null => {
  if (node.type === AST_NODE_TYPES.Literal) {
    return { value: node.value }
  }
  if (
    node.type === AST_NODE_TYPES.UnaryExpression &&
    node.operator === '-' &&
    node.argument.type === AST_NODE_TYPES.Literal
  ) {
    const { value } = node.argument
    if (typeof value === 'number') {
      return { value: -value }
    }
    if (typeof value === 'bigint') {
      return { value: -value }
    }
  }
  return null
}

// Compares two values the way `@sort` orders them: literals by value, then identifiers, then member
// expressions, then the rest, and within each of those kinds by text.
const makeValueComparer = (options: SortOptions, sourceCode: Readonly<TSESLint.SourceCode>) => {
  const fullText = sourceCode.getText()
  const kindOf = (node: TSESTree.Node) =>
    getAstNodeTypeOrder(getLiteralValue(node) ? AST_NODE_TYPES.Literal : node.type)
  return (l: TSESTree.Node, r: TSESTree.Node) => {
    const lLiteral = getLiteralValue(l)
    const rLiteral = getLiteralValue(r)
    if (lLiteral && rLiteral) {
      return compareLiterals(lLiteral.value, rLiteral.value, options)
    }
    return kindOf(l) - kindOf(r) || compareStrings(fullText.slice(...l.range), fullText.slice(...r.range), options)
  }
}

const getPropertyKeyName = (property: ObjectProperty) => {
  if (property.computed) {
    return null
  }
  if (property.key.type === AST_NODE_TYPES.Identifier) {
    return property.key.name
  }
  return property.key.type === AST_NODE_TYPES.Literal ? String(property.key.value) : null
}

// The value at `path` (such as ['user', 'name']) in an object literal, or null where it has none.
const getValueAtPath = (node: TSESTree.Node, path: string[]) => {
  let current: TSESTree.Node = node
  for (const key of path) {
    if (current.type !== AST_NODE_TYPES.ObjectExpression) {
      return null
    }
    const property = current.properties.find(
      (element): element is ObjectProperty =>
        element.type === AST_NODE_TYPES.Property && getPropertyKeyName(element) === key,
    )
    if (!property) {
      return null
    }
    current = property.value
  }
  return current
}

const makeArrayValueComparer = ({
  sourceCode,
  sortBy,
  ...options
}: SortOptions & { sourceCode: Readonly<TSESLint.SourceCode>; sortBy?: string[] }) => {
  const compareValues = reverseIf(options.isReversed, makeValueComparer(options, sourceCode))
  if (!sortBy) {
    return compareValues
  }

  // Elements without a value at the path keep their order after the others, reversed or not.
  return (l: TSESTree.Node, r: TSESTree.Node) => {
    const lValue = getValueAtPath(l, sortBy)
    const rValue = getValueAtPath(r, sortBy)
    if (lValue === null || rValue === null) {
      return (lValue === null ? 1 : 0) - (rValue === null ? 1 : 0)
    }
    return compareValues(lValue, rValue)
  }
}

const makeTypeComparer = (options: SortOptions, sourceCode: Readonly<TSESLint.SourceCode>) => {
  const compareValues = makeValueComparer(options, sourceCode)
  // A literal type ('a', 1) compares as its literal, so literal types come first, by value.
  const valueOf = (type: TSESTree.TypeNode): TSESTree.Node =>
    type.type === AST_NODE_TYPES.TSLiteralType ? type.literal : type
  return reverseIf<TSESTree.TypeNode>(options.isReversed, (l, r) => compareValues(valueOf(l), valueOf(r)))
}

const makeEnumMemberComparer = (options: SortOptions) =>
  reverseIf<TSESTree.TSEnumMember>(options.isReversed, (l, r) => {
    if (l.id.type === AST_NODE_TYPES.Literal && r.id.type === AST_NODE_TYPES.Literal) {
      return compareLiterals(l.id.value, r.id.value, options)
    } else if (l.id.type === AST_NODE_TYPES.Identifier && r.id.type === AST_NODE_TYPES.Identifier) {
      return compareStrings(l.id.name, r.id.name, options)
    } else {
      return getAstNodeTypeOrder(l.id.type) - getAstNodeTypeOrder(r.id.type)
    }
  })

export const ComparerUtils = {
  makeObjectPropertyComparer,
  makeInterfacePropertyComparer,
  makeClassMemberComparer,
  makeArrayValueComparer,
  makeTypeComparer,
  makeEnumMemberComparer,
}
