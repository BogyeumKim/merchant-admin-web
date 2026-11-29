import { z } from 'zod'

import { dummyResponse } from '@/shared/api'

import { buildFaqList } from './faq-dummy'

/** FAQ 분류. 화면 칩 순서도 이 순서다("전체" 칩은 화면이 앞에 붙인다). */
export const FAQ_CATEGORIES = ['payment', 'settlement', 'cashReceipt', 'account', 'app'] as const
export type FaqCategory = (typeof FAQ_CATEGORIES)[number]

export const faqItemSchema = z.object({
  id: z.string(),
  category: z.enum(FAQ_CATEGORIES),
  question: z.string(),
  /** 공지와 같은 이유로 plain text 문단 배열. */
  answer: z.array(z.string()),
})
export type FaqItem = z.infer<typeof faqItemSchema>

export const faqListSchema = z.object({ items: z.array(faqItemSchema) })
export type FaqList = z.infer<typeof faqListSchema>

/**
 * FAQ는 수십 건이라 한 번에 받고 분류·검색은 화면에서 거른다.
 * 서버: `apiJson('/api/faqs', faqListSchema, { signal })`
 */
export function fetchFaqs(signal?: AbortSignal): Promise<FaqList> {
  return dummyResponse(faqListSchema, buildFaqList, { signal })
}
