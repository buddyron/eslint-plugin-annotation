import { AST_NODE_TYPES, TSESTree } from '@typescript-eslint/utils'

import { ComparerUtils } from '../utils/comparer'
import { AnnotationConfig, ConfigUtils } from '../utils/config'
import { createRule } from '../utils/createRule'
import { FixUtils } from '../utils/fix'

type Options = []

export const HAS_UNSORTED_KEYS_MESSAGE_ID = 'hasUnsortedKeys'

type MessageIds = typeof HAS_UNSORTED_KEYS_MESSAGE_ID

// `@sort(by=user.name)` sorts an array of objects by the value at that path.
const getSortBy = ({ value }: AnnotationConfig) => {
  const match = value === null ? null : /^\s*by\s*=\s*([\w$]+(?:\.[\w$]+)*)\s*$/.exec(value)
  return match ? match[1].split('.') : undefined
}

// The node an annotation sits above for a union: the union itself, or the type alias or
// property whose whole type it is (`type A = 'b' | 'a'`, `status: 'b' | 'a'`).
const getUnionOwner = (node: TSESTree.TSUnionType): TSESTree.Node | null => {
  const { parent } = node
  if (parent.type === AST_NODE_TYPES.TSTypeAliasDeclaration) {
    return parent
  }
  if (
    parent.type === AST_NODE_TYPES.TSTypeAnnotation &&
    (parent.parent.type === AST_NODE_TYPES.TSPropertySignature ||
      parent.parent.type === AST_NODE_TYPES.PropertyDefinition)
  ) {
    return parent.parent
  }
  return null
}

export default createRule<Options, MessageIds>({
  name: 'sort',
  meta: {
    docs: {
      description: 'Sort array values or union members if annotated as @sort',
      recommended: true,
    },
    fixable: 'code',
    type: 'suggestion',
    schema: [],
    messages: {
      [HAS_UNSORTED_KEYS_MESSAGE_ID]: `has unsorted keys`,
    },
  },
  defaultOptions: [],
  create(context) {
    const sourceCode = context.sourceCode
    const getConfigAbove = (node: TSESTree.Node) => ConfigUtils.getConfig(sourceCode, '@sort', node.loc.start.line - 1)

    return {
      ArrayExpression(node): void {
        const config = getConfigAbove(node)
        if (!config) {
          return
        }

        const comparer = ComparerUtils.makeArrayValueComparer({ ...config, sourceCode, sortBy: getSortBy(config) })
        FixUtils.reportIfUnsorted(
          context,
          HAS_UNSORTED_KEYS_MESSAGE_ID,
          node,
          node.elements,
          FixUtils.sortAll(comparer),
        )
      },
      TSUnionType(node): void {
        const owner = getUnionOwner(node)
        const config = getConfigAbove(node) ?? (owner && getConfigAbove(owner))
        if (!config) {
          return
        }

        const comparer = ComparerUtils.makeTypeComparer(config, sourceCode)
        FixUtils.reportIfUnsorted(context, HAS_UNSORTED_KEYS_MESSAGE_ID, node, node.types, FixUtils.sortAll(comparer))
      },
    }
  },
})
