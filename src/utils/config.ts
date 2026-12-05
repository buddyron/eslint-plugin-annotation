import { AST_TOKEN_TYPES, TSESLint, TSESTree } from '@typescript-eslint/utils'

export interface AnnotationConfig {
  value: string | null
  isReversed: boolean
  isNatural: boolean
  isIgnoreCase: boolean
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
      return parseAnnotation(line.slice(match.index + match[0].length))
    }
  }

  return null
}

/**
 * Reads what follows an annotation's name: a value in parentheses, such as `yyyy-MM-dd` in
 * `@format-date(yyyy-MM-dd)`, then options joined by `:`, such as `:reversed:deep(2)`.
 * The options end at the first space, so a note can follow them.
 * @param rest The text after the annotation's name.
 * @return The value and options.
 */
const parseAnnotation = (rest: string): AnnotationConfig => {
  let value: string | null = null
  // A space may come before the value and before the options: `@format-date (yyyy)`, `@sort-keys :reversed`
  let optionsText = rest.replace(/^\s+(?=\()/, '')
  if (optionsText.startsWith('(')) {
    const endOffset = optionsText.indexOf(')')
    if (endOffset !== -1) {
      value = optionsText.slice(1, endOffset)
      optionsText = optionsText.slice(endOffset + 1)
    }
  }
  optionsText = optionsText.replace(/^\s+(?=:)/, '')

  const options = (/^\S*/.exec(optionsText)?.[0] ?? '').split(':').filter(Boolean)
  return {
    value,
    isReversed: options.includes('reversed'),
    isNatural: options.includes('natural'),
    isIgnoreCase: options.includes('ignore-case'),
    deepLevel: extractDeepLevel(options),
  }
}

/**
 * Extracts the deep level: `deep(N)` is N levels, a bare `deep` every level.
 * @param options The annotation's options.
 * @return The deep level, 1 when `deep` is not given.
 */
const extractDeepLevel = (options: string[]) => {
  const deep = options.map((option) => /^deep(?:\((\d+)\))?$/.exec(option)).find((execResult) => !!execResult)
  if (!deep) {
    return 1
  }
  return deep[1] === undefined ? Number.MAX_SAFE_INTEGER : parseInt(deep[1], 10)
}

export const ConfigUtils = {
  getConfig,
  parseAnnotation,
}
