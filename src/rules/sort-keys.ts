import { AST_NODE_TYPES, TSESLint, TSESTree } from '@typescript-eslint/utils'

import { ComparerUtils, ObjectProperty } from '../utils/comparer'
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
  let deepLevel = 1
  // ESLint gives the Program node a parent of null, not undefined, so the walk stops on either
  for (let currentNode = node.parent; currentNode; currentNode = currentNode.parent) {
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

// A spread stays where it is and keys do not move across it: keys before it may be overridden by it.
const isProperty = (element: TSESTree.ObjectLiteralElement): element is ObjectProperty =>
  element.type === AST_NODE_TYPES.Property

// Index, call and construct signatures have no key and stay where they are.
const isKeyedSignature = (
  element: TSESTree.TypeElement,
): element is TSESTree.TSPropertySignature | TSESTree.TSMethodSignature =>
  element.type === AST_NODE_TYPES.TSPropertySignature || element.type === AST_NODE_TYPES.TSMethodSignature

// Methods, and fields without an initializer, can move: nothing runs when they are defined.
// A constructor, a static block, a field with an initializer, a computed key, and a member with a decorator on it
// or on its parameters stay in place, so initializers, decorators and key expressions run in the same order.
const isMovableClassMember = (
  member: TSESTree.ClassElement,
): member is
  | TSESTree.MethodDefinition
  | TSESTree.PropertyDefinition
  | TSESTree.TSAbstractMethodDefinition
  | TSESTree.TSAbstractPropertyDefinition => {
  if (member.type === AST_NODE_TYPES.StaticBlock || member.type === AST_NODE_TYPES.TSIndexSignature) {
    return false
  }
  if (member.decorators.length > 0 || member.computed) {
    return false
  }
  if (
    (member.type === AST_NODE_TYPES.MethodDefinition || member.type === AST_NODE_TYPES.TSAbstractMethodDefinition) &&
    member.value.params.some((parameter) => parameter.decorators.length > 0)
  ) {
    return false
  }
  switch (member.type) {
    case AST_NODE_TYPES.MethodDefinition:
      return member.kind !== 'constructor'
    case AST_NODE_TYPES.TSAbstractMethodDefinition:
    case AST_NODE_TYPES.TSAbstractPropertyDefinition:
      return true
    case AST_NODE_TYPES.PropertyDefinition:
      return member.value === null
    default:
      return false
  }
}

export default createRule<Options, MessageIds>({
  name: 'sort-keys',
  meta: {
    docs: {
      description: 'Sort keys of an object, interface, type, enum or class if annotated as @sort-keys',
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
        FixUtils.reportIfUnsorted(context, HAS_UNSORTED_KEYS_MESSAGE_ID, node, node.properties, {
          isSortable: isProperty,
          comparer,
          staysSplit: true,
        })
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
        FixUtils.reportIfUnsorted(context, HAS_UNSORTED_KEYS_MESSAGE_ID, node, node.body, {
          isSortable: isKeyedSignature,
          comparer,
          staysSplit: false,
        })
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
        FixUtils.reportIfUnsorted(context, HAS_UNSORTED_KEYS_MESSAGE_ID, node, node.members, {
          isSortable: isKeyedSignature,
          comparer,
          staysSplit: false,
        })
      },
      TSEnumDeclaration(node): void {
        const config = ConfigUtils.getConfig(sourceCode, '@sort-keys', node.loc.start.line - 1)
        if (!config) {
          return
        }

        const comparer = ComparerUtils.makeEnumMemberComparer(config)
        FixUtils.reportIfUnsorted(
          context,
          HAS_UNSORTED_KEYS_MESSAGE_ID,
          node,
          node.body.members,
          FixUtils.sortAll(comparer),
        )
      },
      ClassBody(node): void {
        const classNode = node.parent
        const config =
          ConfigUtils.getConfig(sourceCode, '@sort-keys', classNode.loc.start.line - 1) ??
          (classNode.parent.type === AST_NODE_TYPES.VariableDeclarator
            ? ConfigUtils.getConfig(sourceCode, '@sort-keys', classNode.parent.parent.loc.start.line - 1)
            : null)
        if (!config) {
          return
        }

        const comparer = ComparerUtils.makeClassMemberComparer(config)
        FixUtils.reportIfUnsorted(context, HAS_UNSORTED_KEYS_MESSAGE_ID, node, node.body, {
          isSortable: isMovableClassMember,
          comparer,
          staysSplit: false,
        })
      },
    }
  },
})
