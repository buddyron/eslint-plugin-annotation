import { TSESLint, TSESTree } from '@typescript-eslint/utils'

import { getParenthesizedRange } from './tokens'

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

export interface SortSpec<Element, Sortable extends Element> {
  // Elements this returns false for stay where they are.
  isSortable: (element: Element) => element is Sortable
  comparer: (l: Sortable, r: Sortable) => number
  // True: an element that stays splits the list, and no element moves across it, as a spread in an
  // object literal (keys before it may be overridden by it). False: the others are sorted around it.
  staysSplit: boolean
}

const sortElements = <Element, Sortable extends Element>(
  elements: readonly Element[],
  { isSortable, comparer, staysSplit }: SortSpec<Element, Sortable>,
) => {
  if (!staysSplit) {
    const sortedSortables = elements.filter(isSortable).sort(comparer)
    let next = 0
    return elements.map((element) => (isSortable(element) ? sortedSortables[next++] : element))
  }

  const sorted: Element[] = []
  let run: Sortable[] = []
  for (const element of elements) {
    if (isSortable(element)) {
      run.push(element)
    } else {
      sorted.push(...run.sort(comparer), element)
      run = []
    }
  }
  return [...sorted, ...run.sort(comparer)]
}

/**
 * Reports `node` when `elements` are out of order, with a fix that reorders them
 * and keeps the text between them (commas, comments, line breaks) in place. An element moves with its parentheses.
 * An array with a hole (`[a, , b]`) is left alone: a hole has no text to move.
 */
const reportIfUnsorted = <MessageId extends string, Element extends TSESTree.Node, Sortable extends Element>(
  context: Readonly<TSESLint.RuleContext<MessageId, []>>,
  messageId: MessageId,
  node: TSESTree.Node,
  elements: readonly (Element | null)[],
  spec: SortSpec<Element, Sortable>,
) => {
  if (elements.length === 0 || elements.some((element) => element === null)) {
    return
  }

  const current = elements as readonly Element[]
  const sorted = sortElements(current, spec)
  if (sorted.every((element, index) => element === current[index])) {
    return
  }

  const rangeOf = (element: Element) => getParenthesizedRange(context.sourceCode, element)
  const diffRanges = current.map((from, index) => ({ from: rangeOf(from), to: rangeOf(sorted[index]) }))
  const fixedText = getFixedText(context.sourceCode, node.range, diffRanges)

  context.report({
    node,
    messageId,
    fix: (fixer) => fixer.replaceTextRange(node.range, fixedText),
  })
}

// A spec that sorts every element.
const sortAll = <Element>(comparer: (l: Element, r: Element) => number): SortSpec<Element, Element> => ({
  isSortable: (element): element is Element => true,
  comparer,
  staysSplit: false,
})

export const FixUtils = {
  sortAll,
  reportIfUnsorted,
}
