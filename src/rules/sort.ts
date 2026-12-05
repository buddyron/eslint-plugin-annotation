import { ComparerUtils } from '../utils/comparer'
import { ConfigUtils } from '../utils/config'
import { createRule } from '../utils/createRule'
import { FixUtils } from '../utils/fix'

type Options = []

export const HAS_UNSORTED_KEYS_MESSAGE_ID = 'hasUnsortedKeys'

type MessageIds = typeof HAS_UNSORTED_KEYS_MESSAGE_ID

export default createRule<Options, MessageIds>({
  name: 'sort',
  meta: {
    docs: {
      description: 'Sort array if annotated as @sort',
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
      ArrayExpression(node): void {
        const config = ConfigUtils.getConfig(sourceCode, '@sort', node.loc.start.line - 1)
        if (!config) {
          return
        }

        const comparer = ComparerUtils.makeArrayValueComparer({ isReversed: config.isReversed, sourceCode })
        FixUtils.reportIfUnsorted(context, HAS_UNSORTED_KEYS_MESSAGE_ID, node, node.elements, comparer)
      },
    }
  },
})
