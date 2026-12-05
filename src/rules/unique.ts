import { ConfigUtils } from '../utils/config'
import { createRule } from '../utils/createRule'

type Options = []

export const DUPLICATE_VALUES_MESSAGE_ID = 'duplicateValues'

type MessageIds = typeof DUPLICATE_VALUES_MESSAGE_ID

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

        const elements = node.elements
        const uniqueElements = Array.from(
          new Set(elements.map((element) => (element === null ? '' : sourceCode.getText(element)))),
        )

        if (elements.length !== uniqueElements.length) {
          context.report({
            node,
            messageId: DUPLICATE_VALUES_MESSAGE_ID,
            fix(fixer) {
              const fixedArray = uniqueElements.join(', ')
              return fixer.replaceText(node, `[${fixedArray}]`)
            },
          })
        }
      },
    }
  },
})
