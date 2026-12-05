import { ESLintUtils } from '@typescript-eslint/utils'

export interface AnnotationRuleDocs {
  recommended?: boolean
}

export const createRule = ESLintUtils.RuleCreator<AnnotationRuleDocs>(
  (name) => `https://github.com/buddyron/eslint-plugin-annotation/blob/master/documents/${name}.md`,
)
