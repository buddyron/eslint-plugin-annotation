import { parse } from '@typescript-eslint/parser'
import { AST_NODE_TYPES, TSESLint, TSESTree } from '@typescript-eslint/utils'

import { ComparerUtils, ObjectProperty, SortOptions } from '../../src/utils/comparer'

// Every comparer must be a consistent order over whatever mix of kinds it meets, or the sort's result
// depends on the order the engine happens to compare in.
const expectConsistent = <T>(items: T[], comparer: (l: T, r: T) => number) => {
  const compare = (l: T, r: T) => Math.sign(comparer(l, r)) || 0
  for (const a of items) {
    expect(compare(a, a)).toBe(0)
    for (const b of items) {
      expect(compare(a, b)).toBe(-compare(b, a) || 0)
      for (const c of items) {
        if (compare(a, b) <= 0 && compare(b, c) <= 0) {
          expect(compare(a, c)).toBeLessThanOrEqual(0)
        }
      }
    }
  }
}

const parseFirst = (code: string) => {
  const program = parse(code, { range: true, loc: true }) as TSESTree.Program
  const sourceCode = { getText: () => code } as unknown as Readonly<TSESLint.SourceCode>
  return { statement: program.body[0], sourceCode }
}

const sortBy = <T>(items: T[], comparer: (l: T, r: T) => number) => [...items].sort(comparer)

const optionSets: SortOptions[] = [
  { isReversed: false, isNatural: false, isIgnoreCase: false },
  { isReversed: true, isNatural: true, isIgnoreCase: true },
]

describe.each(optionSets)('comparers with %j', (options) => {
  it('orders object keys consistently', () => {
    const code =
      "const o = { b: 1, a: 1, 'c': 1, 2: 1, 10: 1, [KEY]: 1, [obj.B]: 1, [obj.A]: 1, [f()]: 1, ['d']: 1, [`t`]: 1, [a.b.c]: 1, [obj[K]]: 1 }"
    const { statement } = parseFirst(code)
    const declaration = statement as TSESTree.VariableDeclaration
    const object = declaration.declarations[0].init as TSESTree.ObjectExpression
    const properties = object.properties.filter(
      (property): property is ObjectProperty => property.type === AST_NODE_TYPES.Property,
    )
    expectConsistent(properties, ComparerUtils.makeObjectPropertyComparer(options))
  })

  it('orders class members consistently, private names among them', () => {
    const code = "class C { #b() {} b() {} [f()]() {} #a() {} 'q'() {} [K]() {} [o.p]() {} a() {} 1() {} }"
    const { statement } = parseFirst(code)
    const members = (statement as TSESTree.ClassDeclaration).body.body as TSESTree.MethodDefinition[]
    expectConsistent(members, ComparerUtils.makeClassMemberComparer(options))
  })

  it('orders array values consistently', () => {
    const code =
      "const a = [2, -1, 1, 1n, -2n, 'a', 'B', 'item10', 'item2', null, true, false, x, y, a.b, f(), { x: 1 }, [1], (c, d), /r/, /q/, `t`, -x, +1]"
    const { statement, sourceCode } = parseFirst(code)
    const array = (statement as TSESTree.VariableDeclaration).declarations[0].init as TSESTree.ArrayExpression
    const elements = array.elements as TSESTree.Expression[]
    expectConsistent(elements, ComparerUtils.makeArrayValueComparer({ ...options, sourceCode }))
  })
})

describe('key order', () => {
  it('puts literals, names, private names, then computed keys', () => {
    // `[obj[A]]` is not a member by name, so it ties with the other computed keys and keeps its place among them
    const code = "class C { [f()]() {} [obj[A]]() {} [obj.B]() {} [K]() {} #a() {} b() {} 'c'() {} 2() {} }"
    const { statement } = parseFirst(code)
    const members = (statement as TSESTree.ClassDeclaration).body.body as TSESTree.MethodDefinition[]
    const comparer = ComparerUtils.makeClassMemberComparer({ isReversed: false, isNatural: false, isIgnoreCase: false })
    const text = (member: TSESTree.MethodDefinition) => code.slice(member.key.range[0], member.key.range[1])
    expect(sortBy(members, comparer).map(text)).toEqual(['2', "'c'", 'b', '#a', 'K', 'obj.B', 'f()', 'obj[A]'])
  })
})
