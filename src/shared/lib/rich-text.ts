import { z } from 'zod'

/**
 * 서버가 글(공지·FAQ)의 HTML에서 허용한 태그만 남겨 주는 트리. CSP(Trusted Types)가 HTML 문자열 해석을 모두 막으므로
 * 웹은 HTML을 받지 않고 이 트리를 React 요소로 그린다(`shared/ui/rich-text`).
 */
const RICH_TEXT_TAGS = [
  'p',
  'h3',
  'ul',
  'ol',
  'li',
  'strong',
  's',
  'br',
  'a',
  'table',
  'thead',
  'tbody',
  'tr',
  'th',
  'td',
] as const

const spanSchema = z.number().int().min(1).max(100).optional().catch(undefined)

export type RichTextElement = {
  tag: (typeof RICH_TEXT_TAGS)[number]
  href?: string | undefined
  colSpan?: number | undefined
  rowSpan?: number | undefined
  children: RichTextNode[]
}
export type RichTextNode = string | RichTextElement

const richTextNodeSchema: z.ZodType<RichTextNode> = z.lazy(() =>
  z.union([
    z.string(),
    z.object({
      tag: z.enum(RICH_TEXT_TAGS),
      /** 서버도 거르지만 `javascript:` 같은 주소가 링크가 되지 않게 웹에서도 https·tel만 받는다(아니면 글자로만 보인다). */
      href: z
        .string()
        .regex(/^(https:\/\/|tel:)/i)
        .optional()
        .catch(undefined),
      colSpan: spanSchema,
      rowSpan: spanSchema,
      children: z.array(richTextNodeSchema).default([]),
    }),
  ]),
)

export const richTextSchema = z.array(richTextNodeSchema)
