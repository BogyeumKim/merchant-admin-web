import { z } from 'zod'

import { apiJson } from '@/shared/api'
import { richTextSchema } from '@/shared/lib/rich-text'

const faqItemSchema = z.object({
  id: z.string(),
  question: z.string(),
  /** 글자만 있는 답변. 검색에 쓰고, 트리가 없으면 화면에도 쓴다. */
  answer: z.string(),
  /** 표·목록·링크가 있는 답변(공지 `bodyNodes`와 같은 모양). */
  answerNodes: richTextSchema.optional().catch(undefined),
})
export type FaqItem = z.infer<typeof faqItemSchema>

const faqListSchema = z.object({ items: z.array(faqItemSchema) })

/** 수십 건이라 한 번에 받고 검색은 화면에서 거른다. 분류는 서버 자료에 이름표가 없어 두지 않는다. */
export function fetchFaqs(signal?: AbortSignal): Promise<z.infer<typeof faqListSchema>> {
  return apiJson('/api/faqs', faqListSchema, { signal })
}
