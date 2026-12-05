import { AST_NODE_TYPES, TSESLint, TSESTree } from '@typescript-eslint/utils'

import { ComparerUtils } from '../utils/comparer'
import { ConfigUtils } from '../utils/config'
import { createRule } from '../utils/createRule'
import { FixUtils } from '../utils/fix'

type Options = []

export const HAS_UNSORTED_KEYS_MESSAGE_ID = 'hasUnsortedKeys'

type MessageIds = typeof HAS_UNSORTED_KEYS_MESSAGE_ID

// Finds the @sort-keys annotation on the nearest declaration above `node`, and whether `node`
// is nested within the depth that annotation's `deep` option reaches.
const getParentNodeConfig = (
  node: TSESTree.Node,
  parentTypes: AST_NODE_TYPES[],
  deepCountingTypes: AST_NODE_TYPES[],
  sourceCode: Readonly<TSESLint.SourceCode>,
) => {
  let currentNode: TSESTree.Node | undefined = node
  let deepLevel = 1
  while ((currentNode = currentNode.parent) !== undefined) {
    if (deepCountingTypes.includes(currentNode.type)) {
      deepLevel += 1
    }
    if (parentTypes.includes(currentNode.type)) {
      const config = ConfigUtils.getConfig(sourceCode, '@sort-keys', currentNode.loc.start.line - 1)
      if (config === null || config.deepLevel < deepLevel) {
        return null
      }
      return config
    }
  }
  return null
}

export default createRule<Options, MessageIds>({
  name: 'sort-keys',
  meta: {
    docs: {
      description: 'Sort keys in object if annotated as @sort-keys',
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

    return {
      ObjectExpression(node): void {
        const config = getParentNodeConfig(
          node,
          [AST_NODE_TYPES.VariableDeclaration, AST_NODE_TYPES.TSTypeAliasDeclaration],
          [AST_NODE_TYPES.ObjectExpression],
          sourceCode,
        )
        if (!config) {
          return
        }

        const comparer = ComparerUtils.makeObjectPropertyComparer(config)
        FixUtils.reportIfUnsorted(context, HAS_UNSORTED_KEYS_MESSAGE_ID, node, node.properties, comparer)
      },
      TSInterfaceBody(node): void {
        const config = getParentNodeConfig(
          node,
          [AST_NODE_TYPES.TSInterfaceDeclaration],
          [AST_NODE_TYPES.TSInterfaceBody],
          sourceCode,
        )
        if (!config) {
          return
        }

        const comparer = ComparerUtils.makeInterfacePropertyComparer(config)
        FixUtils.reportIfUnsorted(context, HAS_UNSORTED_KEYS_MESSAGE_ID, node, node.body, comparer)
      },
      TSTypeLiteral(node): void {
        const config = getParentNodeConfig(
          node,
          [AST_NODE_TYPES.TSInterfaceDeclaration, AST_NODE_TYPES.TSTypeAliasDeclaration],
          [AST_NODE_TYPES.TSInterfaceBody, AST_NODE_TYPES.TSTypeLiteral],
          sourceCode,
        )
        if (!config) {
          return
        }

        const comparer = ComparerUtils.makeInterfacePropertyComparer(config)
        FixUtils.reportIfUnsorted(context, HAS_UNSORTED_KEYS_MESSAGE_ID, node, node.members, comparer)
      },
      TSEnumDeclaration(node): void {
        const config = ConfigUtils.getConfig(sourceCode, '@sort-keys', node.loc.start.line - 1)
        if (!config) {
          return
        }

        const comparer = ComparerUtils.makeEnumMemberComparer(config)
        FixUtils.reportIfUnsorted(context, HAS_UNSORTED_KEYS_MESSAGE_ID, node, node.body.members, comparer)
      },
    }
  },
})
