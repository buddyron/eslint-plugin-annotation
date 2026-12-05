import { AST_NODE_TYPES, TSESLint, TSESTree } from '@typescript-eslint/utils'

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

const startsLine = (node: TSESTree.Node, sourceCode: Readonly<TSESLint.SourceCode>) => {
  const before = sourceCode.getTokenBefore(node)
  return !before || before.loc.end.line < node.loc.start.line
}

const TYPED_MEMBERS = new Set([
  AST_NODE_TYPES.TSPropertySignature,
  AST_NODE_TYPES.TSIndexSignature,
  AST_NODE_TYPES.PropertyDefinition,
  AST_NODE_TYPES.TSAbstractPropertyDefinition,
  AST_NODE_TYPES.AccessorProperty,
  AST_NODE_TYPES.TSAbstractAccessorProperty,
])

// The declaration a union is the whole type of: a type alias, a member, a variable or a parameter.
// A parameter is its own declaration only on a line of its own, else an annotation above it is the function's.
const getUnionOwner = (node: TSESTree.TSUnionType, sourceCode: Readonly<TSESLint.SourceCode>): TSESTree.Node | null => {
  const { parent } = node
  if (parent.type === AST_NODE_TYPES.TSTypeAliasDeclaration) {
    return parent
  }
  if (parent.type !== AST_NODE_TYPES.TSTypeAnnotation) {
    return null
  }
  const holder = parent.parent
  if (TYPED_MEMBERS.has(holder.type)) {
    return holder
  }
  if (holder.type !== AST_NODE_TYPES.Identifier) {
    return null
  }
  if (holder.parent.type === AST_NODE_TYPES.VariableDeclarator) {
    return holder.parent.parent
  }
  const parameter = holder.parent.type === AST_NODE_TYPES.TSParameterProperty ? holder.parent : holder
  return startsLine(parameter, sourceCode) ? parameter : null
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
        // The annotation sits above the union where it starts a line, or above the declaration it is the type of
        const owner = getUnionOwner(node, sourceCode)
        const config = (startsLine(node, sourceCode) ? getConfigAbove(node) : null) ?? (owner && getConfigAbove(owner))
        if (!config) {
          return
        }

        const comparer = ComparerUtils.makeTypeComparer(config, sourceCode)
        FixUtils.reportIfUnsorted(context, HAS_UNSORTED_KEYS_MESSAGE_ID, node, node.types, FixUtils.sortAll(comparer))
      },
    }
  },
})
