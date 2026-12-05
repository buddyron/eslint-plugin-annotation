import { TSESLint, TSESTree } from '@typescript-eslint/utils'

const START = 0
const END = 1

const getFixedText = (
  sourceCode: Readonly<TSESLint.SourceCode>,
  nodeRange: TSESTree.Range,
  diffRange: { from: TSESTree.Range; to: TSESTree.Range }[],
) => {
  const allText = sourceCode.getText()

  const prefix = allText.slice(nodeRange[START], diffRange[0].from[START])
  const postfix = allText.slice(diffRange[diffRange.length - 1].from[END], nodeRange[END])

  return [
    prefix,
    ...diffRange.map(({ to: toRange }, offset) => {
      const text = allText.slice(toRange[START], toRange[END])
      if (offset === 0) {
        return text
      }

      const textPrefix = allText.slice(diffRange[offset - 1].from[END], diffRange[offset].from[START])
      return `${textPrefix}${text}`
    }),
    postfix,
  ].join('')
}

/**
 * Reports `node` when `elements` are out of `comparer` order, with a fix that reorders them
 * and keeps the text between them (commas, comments, line breaks) in place.
 * An array with a hole (`[a, , b]`) is left alone: a hole has no text to move.
 */
const reportIfUnsorted = <MessageId extends string, Element extends TSESTree.Node>(
  context: Readonly<TSESLint.RuleContext<MessageId, []>>,
  messageId: MessageId,
  node: TSESTree.Node,
  elements: readonly (Element | null)[],
  comparer: (l: Element, r: Element) => number,
) => {
  if (elements.some((element) => element === null)) {
    return
  }

  const current = elements as readonly Element[]
  const sorted = [...current].sort(comparer)
  if (sorted.every((element, index) => element === current[index])) {
    return
  }

  const diffRanges = current.map((from, index) => ({ from: from.range, to: sorted[index].range }))
  const fixedText = getFixedText(context.sourceCode, node.range, diffRanges)

  context.report({
    node,
    messageId,
    fix: (fixer) => fixer.replaceTextRange(node.range, fixedText),
  })
}

export const FixUtils = {
  reportIfUnsorted,
}
