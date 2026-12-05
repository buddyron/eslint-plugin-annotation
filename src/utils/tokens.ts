import { ASTUtils, TSESLint, TSESTree } from '@typescript-eslint/utils'

/**
 * The first and last tokens of `node` with the parentheses around it: `(() => void)` in a union, `(b)` in an array.
 * A node's range leaves its parentheses out, so text moved or removed by that range would leave them behind.
 * In a list of two or more, a pair right around one element can only be that element's own.
 */
export const getParenthesizedTokens = (sourceCode: Readonly<TSESLint.SourceCode>, node: TSESTree.Node) => {
  let first = sourceCode.getFirstToken(node)!
  let last = sourceCode.getLastToken(node)!
  for (;;) {
    const before = sourceCode.getTokenBefore(first)
    const after = sourceCode.getTokenAfter(last)
    if (!before || !after || !ASTUtils.isOpeningParenToken(before) || !ASTUtils.isClosingParenToken(after)) {
      return { first, last }
    }
    first = before
    last = after
  }
}

export const getParenthesizedRange = (
  sourceCode: Readonly<TSESLint.SourceCode>,
  node: TSESTree.Node,
): TSESTree.Range => {
  const { first, last } = getParenthesizedTokens(sourceCode, node)
  return [first.range[0], last.range[1]]
}
