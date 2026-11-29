import { z } from 'zod'

import { dummyResponse } from '@/shared/api'

import { buildTermsDetail, buildTermsList } from './terms-dummy'

export const termsSummarySchema = z.object({
  id: z.string(),
  title: z.string(),
  /** 시행일(YYYY-MM-DD, 한국 날짜) */
  effectiveDate: z.iso.date(),
})
export type TermsSummary = z.infer<typeof termsSummarySchema>

export const termsListSchema = z.object({ items: z.array(termsSummarySchema) })
export type TermsList = z.infer<typeof termsListSchema>

/**
 * 본문은 공지와 같은 이유로 plain text(조항 제목 + 문단 배열).
 * 이전 버전 목록은 계약 전이라 받지 않는다(docs/pending-decisions.md "약관 이전 버전").
 */
export const termsDetailSchema = termsSummarySchema.extend({
  sections: z.array(z.object({ heading: z.string(), paragraphs: z.array(z.string()) })),
})
export type TermsDetail = z.infer<typeof termsDetailSchema>

/** 서버: `apiJson('/api/terms', termsListSchema, { signal })` */
export function fetchTermsList(signal?: AbortSignal): Promise<TermsList> {
  return dummyResponse(termsListSchema, buildTermsList, { signal })
}

/** 서버: `apiJson(\`/api/terms/${encodeURIComponent(id)}\`, termsDetailSchema, { signal })`. 없는 id는 404. */
export function fetchTerms(id: string, signal?: AbortSignal): Promise<TermsDetail> {
  return dummyResponse(termsDetailSchema, () => buildTermsDetail(id), { signal })
}
