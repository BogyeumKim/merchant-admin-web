import { z } from 'zod'

import { cursorPageSchema, dummyResponse, type CursorPageParams } from '@/shared/api'

import type { PreviewFeature } from '../scenarios'

import { buildPreviewMerchantPage } from './preview-merchant-dummy'

/**
 * 시안 전용 가맹점 검색 API(더미). 결제 요청 가맹점 고르기와 필터 시트의 가맹점 단계가 함께 쓴다.
 * 모양은 목록 API 규칙(커서 페이지 `{ items, nextCursor }`)에 검색 결과 수(`totalCount`)를 더했다.
 * 서버가 생기면 `dummyResponse(...)` 한 줄을 `apiJson(\`/api/merchants${toQueryString(...)}\`, schema, { signal })`로 바꾼다.
 */
export const PREVIEW_MERCHANT_PAGE_SIZE = 50

export const previewMerchantSchema = z.object({
  mid: z.string(),
  name: z.string(),
  paymentType: z.string(),
})
export type PreviewMerchant = z.infer<typeof previewMerchantSchema>

const previewMerchantPageSchema = cursorPageSchema(previewMerchantSchema).extend({
  /** 검색 조건에 맞는 전체 수("검색 결과 N곳"). */
  totalCount: z.number().int().min(0),
})
export type PreviewMerchantPage = z.infer<typeof previewMerchantPageSchema>

export type PreviewMerchantFilters = {
  scenarioId: string
  /** 이 기능을 쓸 수 있는(available) 가맹점만. 없으면 범위 안 전체. */
  feature?: PreviewFeature
  /** 위 단계에서 고른 경로(필터 시트의 총판·대리점·딜러). */
  nodes: readonly string[]
  /** 앞뒤 공백을 뺀 검색어. 빈 문자열이면 전체. */
  keyword: string
  /** 시안 확인용: 첫 페이지(first)나 다음 페이지(next)를 일부러 실패시킨다(`?fail=`). */
  fail?: 'first' | 'next'
}

export function fetchPreviewMerchants(
  filters: PreviewMerchantFilters,
  page: CursorPageParams,
  signal?: AbortSignal,
): Promise<PreviewMerchantPage> {
  return dummyResponse(
    previewMerchantPageSchema,
    () => buildPreviewMerchantPage(filters, { ...page, size: page.size ?? PREVIEW_MERCHANT_PAGE_SIZE }),
    { signal },
  )
}
