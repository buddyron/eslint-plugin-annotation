import { AST_NODE_TYPES, AST_TOKEN_TYPES, TSESLint, TSESTree } from '@typescript-eslint/utils'

import { ConfigUtils } from '../utils/config'
import { createRule } from '../utils/createRule'
import { getParenthesizedTokens } from '../utils/tokens'

type Options = []

export const DUPLICATE_VALUES_MESSAGE_ID = 'duplicateValues'

type MessageIds = typeof DUPLICATE_VALUES_MESSAGE_ID

type Element = TSESTree.Expression | TSESTree.SpreadElement

// What makes two elements the same: a literal's value ('a' and "a", 1 and 1.0, /a/ and /a/), else the element's text.
const getIdentity = (element: Element, sourceCode: Readonly<TSESLint.SourceCode>) =>
  element.type === AST_NODE_TYPES.Literal
    ? `${typeof element.value}:${String(element.value)}`
    : `text:${sourceCode.getText(element)}`

// The range that removes a duplicate element and keeps the rest of the array as it was written.
// On a line of its own, the element goes with its whole line: its comma and a comment after it.
// Otherwise it goes with the comma before it: `[a, b, a]` becomes `[a, b]`.
const getRemovalRange = (element: Element, sourceCode: Readonly<TSESLint.SourceCode>): TSESTree.Range => {
  // `(b)` goes with its parentheses
  const { first, last } = getParenthesizedTokens(sourceCode, element)
  const commaBefore = sourceCode.getTokenBefore(first)!
  const tokenAfter = sourceCode.getTokenAfter(last)!
  let end: TSESTree.Token = tokenAfter.value === ',' ? tokenAfter : last

  // A comment that follows on the same line belongs to the element
  let next = sourceCode.getTokenAfter(end, { includeComments: true })
  while (
    next &&
    (next.type === AST_TOKEN_TYPES.Line || next.type === AST_TOKEN_TYPES.Block) &&
    next.loc.start.line === end.loc.end.line
  ) {
    end = next
    next = sourceCode.getTokenAfter(end, { includeComments: true })
  }

  const isOnOwnLine =
    commaBefore.loc.end.line < first.loc.start.line && (!next || next.loc.start.line > end.loc.end.line)
  if (isOnOwnLine) {
    return [
      sourceCode.getIndexFromLoc({ line: first.loc.start.line, column: 0 }),
      sourceCode.getIndexFromLoc({ line: end.loc.end.line + 1, column: 0 }),
    ]
  }
  return [commaBefore.range[0], last.range[1]]
}

export default createRule<Options, MessageIds>({
  name: 'unique',
  meta: {
    docs: {
      description: 'Ensure array values are unique if annotated with @unique',
      recommended: true,
    },
    fixable: 'code',
    type: 'problem',
    schema: [],
    messages: {
      [DUPLICATE_VALUES_MESSAGE_ID]: 'Array contains duplicate values.',
    },
  },
  defaultOptions: [],
  create(context) {
    const sourceCode = context.sourceCode

    return {
      ArrayExpression(node) {
        const config = ConfigUtils.getConfig(sourceCode, '@unique', node.loc.start.line - 1)
        if (!config) {
          return
        }

        const seen = new Set<string>()
        const duplicates = node.elements.filter((element): element is Element => {
          if (element === null) {
            return false
          }
          const identity = getIdentity(element, sourceCode)
          const isDuplicate = seen.has(identity)
          seen.add(identity)
          return isDuplicate
        })

        if (duplicates.length > 0) {
          context.report({
            node,
            messageId: DUPLICATE_VALUES_MESSAGE_ID,
            fix: (fixer) => duplicates.map((duplicate) => fixer.removeRange(getRemovalRange(duplicate, sourceCode))),
          })
        }
      },
    }
  },
})
