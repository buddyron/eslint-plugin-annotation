import { Node, Range } from '@typescript-eslint/types/dist/generated/ast-spec'
import { SourceCode } from '@typescript-eslint/utils/dist/ts-eslint'

const START = 0
const END = 1

const getFixedText = (sourceCode: SourceCode, node: Node, diffs: { from: Node; to: Node }[]) => {
  const allText = sourceCode.getText()

  const nodeRange = node.range
  const diffRange = diffs.map(({ from, to }) => {
    const fromComments = sourceCode.getCommentsBefore(from)
    const fromStart = fromComments.length > 0 ? fromComments[0].range[START] : from.range[START]
    const fromEnd = from.range[END]

    const toComments = sourceCode.getCommentsBefore(to)
    const toStart = toComments.length > 0 ? toComments[0].range[START] : to.range[START]
    const toEnd = to.range[END]

    return {
      from: [fromStart, fromEnd],
      to: [toStart, toEnd],
    }
  })

  const prefix = allText.slice(nodeRange[START], diffRange[0].from[START])
  const postfix = allText.slice(diffRange[diffRange.length - 1].from[END], nodeRange[END])

  const originalText = allText.slice(nodeRange[START], nodeRange[END])
  const fixedText = [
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

  console.log('originalText:', originalText)
  console.log('fixedText:', fixedText)

  return fixedText
}

export const FixUtils = {
  getFixedText,
}
