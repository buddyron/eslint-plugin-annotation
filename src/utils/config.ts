import { AST_TOKEN_TYPES, TSESLint, TSESTree } from '@typescript-eslint/utils'

export interface AnnotationConfig {
  value: string | null
  isReversed: boolean
  deepLevel: number
}

// A file's comments by the line they end on, built once per file instead of once per node.
const commentsByEndLineCache = new WeakMap<Readonly<TSESLint.SourceCode>, Map<number, TSESTree.Comment>>()

const getCommentsByEndLine = (sourceCode: Readonly<TSESLint.SourceCode>) => {
  let commentsByEndLine = commentsByEndLineCache.get(sourceCode)
  if (!commentsByEndLine) {
    commentsByEndLine = new Map()
    for (const comment of sourceCode.getAllComments()) {
      const isComment = comment.type === AST_TOKEN_TYPES.Line || comment.type === AST_TOKEN_TYPES.Block
      if (isComment && !commentsByEndLine.has(comment.loc.end.line)) {
        commentsByEndLine.set(comment.loc.end.line, comment)
      }
    }
    commentsByEndLineCache.set(sourceCode, commentsByEndLine)
  }
  return commentsByEndLine
}

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * Reads the annotation from the comment that ends on the given line.
 * The name matches as a whole word, so `@sort` does not match `@sort-keys`.
 * @param sourceCode The source code object.
 * @param annotationName The annotation to look for, such as `@sort`.
 * @param commentEndLine The line the comment must end on.
 * @return The annotation's options, or null when there is no such annotation.
 */
const getConfig = (
  sourceCode: Readonly<TSESLint.SourceCode>,
  annotationName: string,
  commentEndLine: number,
): AnnotationConfig | null => {
  const comment = getCommentsByEndLine(sourceCode).get(commentEndLine)
  if (!comment) {
    return null
  }

  const annotationPattern = new RegExp(`(?:^|\\s)${escapeRegExp(annotationName)}(?=$|[\\s:(])`)

  for (const line of comment.value.split('\n')) {
    const match = annotationPattern.exec(line)
    if (match) {
      const annotation = line.slice(match.index).trim()
      const options = annotation.split(':')
      return {
        value: extractValue(annotation),
        isReversed: options.includes('reversed'),
        deepLevel: extractDeepLevel(options),
      }
    }
  }

  return null
}

/**
 * Extracts the value in parentheses, such as `yyyy-MM-dd` in `@format-date(yyyy-MM-dd)`.
 * @param annotation The annotation text, from its name on.
 * @return The value, or null when there is none.
 */
const extractValue = (annotation: string) => {
  const startOffset = annotation.indexOf('(')
  const endOffset = annotation.indexOf(')', startOffset)

  if (startOffset === -1 || endOffset === -1) {
    return null
  }

  return annotation.slice(startOffset + 1, endOffset)
}

/**
 * Extracts the deep level: `deep(N)` is N levels, a bare `deep` every level.
 * @param options The annotation split on `:`.
 * @return The deep level, 1 when `deep` is not given.
 */
const extractDeepLevel = (options: string[]) => {
  const matchedExecResult = options.map((option) => /deep(\((\d+)\))?/.exec(option)).find((execResult) => !!execResult)

  if (!matchedExecResult) {
    return 1
  }

  const level = parseInt(matchedExecResult[2], 10)

  if (isNaN(level)) {
    return Number.MAX_SAFE_INTEGER
  }

  return level
}

export const ConfigUtils = {
  getConfig,
}
