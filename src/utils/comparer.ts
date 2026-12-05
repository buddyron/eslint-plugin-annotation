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

const compareKeys = (l: KeyedNode, r: KeyedNode, options: SortOptions) => {
  if (l.key.type === AST_NODE_TYPES.Literal && r.key.type === AST_NODE_TYPES.Literal) {
    const lKey = l.key.value ?? ''
    const rKey = r.key.value ?? ''
    if (typeof lKey === 'string' && typeof rKey === 'string') {
      return compareStrings(lKey, rKey, options)
    }
    return lKey === rKey ? 0 : lKey < rKey ? -1 : 1
  } else if (
    (l.key.type === AST_NODE_TYPES.Identifier && r.key.type === AST_NODE_TYPES.Identifier) ||
    (l.key.type === AST_NODE_TYPES.PrivateIdentifier && r.key.type === AST_NODE_TYPES.PrivateIdentifier)
  ) {
    // Computed key should place at right side (ex: { [KEY]: value })
    if (l.computed !== r.computed) {
      return l.computed ? 1 : -1
    }
    return compareStrings(l.key.name, r.key.name, options)
  } else if (
    l.key.type === AST_NODE_TYPES.MemberExpression &&
    r.key.type === AST_NODE_TYPES.MemberExpression &&
    l.key.object.type === AST_NODE_TYPES.Identifier &&
    r.key.object.type === AST_NODE_TYPES.Identifier &&
    (l.key.property.type === AST_NODE_TYPES.Identifier || l.key.property.type === AST_NODE_TYPES.PrivateIdentifier) &&
    (r.key.property.type === AST_NODE_TYPES.Identifier || r.key.property.type === AST_NODE_TYPES.PrivateIdentifier)
  ) {
    // Computed key should place at right side (ex: { [obj.KEY]: value })
    if (l.computed !== r.computed) {
      return l.computed ? 1 : -1
    }
    return (
      compareStrings(l.key.object.name, r.key.object.name, options) ||
      compareStrings(l.key.property.name, r.key.property.name, options)
    )
  } else {
    // Other types should sort as [Literal, Identifier, MemberExpression, others]; private names come last
    return getAstNodeTypeOrder(l.key.type) - getAstNodeTypeOrder(r.key.type)
  }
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

// Compares two values the way `@sort` orders them: literals by value, nodes of one kind by their text,
// and otherwise by kind (literals, then identifiers, then member expressions, then the rest), then by text.
const makeValueComparer = (options: SortOptions, sourceCode: Readonly<TSESLint.SourceCode>) => {
  const fullText = sourceCode.getText()
  return (l: TSESTree.Node, r: TSESTree.Node) => {
    if (l.type === AST_NODE_TYPES.Literal && r.type === AST_NODE_TYPES.Literal) {
      return compareLiterals(l.value, r.value, options)
    }
    return (
      getAstNodeTypeOrder(l.type) - getAstNodeTypeOrder(r.type) ||
      compareStrings(fullText.slice(...l.range), fullText.slice(...r.range), options)
    )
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
