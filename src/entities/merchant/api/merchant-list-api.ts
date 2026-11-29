import { z } from 'zod'

import { cursorPageSchema, dummyResponse, type CursorPageParams } from '@/shared/api'

import { MERCHANT_STATUSES, type FeatureKey, type FeatureStatus, type MerchantStatus } from '../model/feature-status'

import { buildMerchantPage } from './merchant-dummy'
import { serverFeaturesSchema } from './merchant-features-api'

/**
 * 계정 범위 안 가맹점 검색(결제 요청의 가맹점 고르기, 목록 필터의 가맹점 단계, 전체메뉴 가맹점 정보). 서버 계약 전이라 더미다.
 * 화면 쪽 모양은 목록 API 규칙(커서 `{ items, nextCursor }`)에 검색 결과 수 `totalCount`를 더했다. 서버는 빈 필드를 생략한다.
 *
 * TODO(서버 계약): 서버 `GET /api/merchants`는 지금 **페이지 번호 방식**(쿼리 `keyword`·`status`·`feature`·`featureState`·
 * `page`(0부터)·`size`(최대 50), 응답 `{ items, page, size, totalCount }`)이다. 붙일 때는 아래 더미 한 줄을
 * `apiJson(\`/api/merchants${toQueryString({ ...query, page })}\`, 서버 페이지 스키마, { signal })`로 바꾸고 응답을 커서로 바꿔 준다
 * (커서 = 다음 페이지 번호를 불투명 문자열로, `(page + 1) * size < totalCount`일 때만). 서버가 커서로 바뀌면 변환 없이
 * `merchantListPageSchema`로 바로 받는다. 그때 `buildMerchantPage`(merchant-dummy.ts)를 지운다.
 */
export const MERCHANT_LIST_MAX_SIZE = 50
export const MERCHANT_KEYWORD_MAX_LENGTH = 50

/** 계층 id는 형식이 정해지지 않아 문자열로 맞춰 받는다(숫자로 와도 됨). */
const nodeIdSchema = z.coerce.string().optional()

export const merchantListItemSchema = z.object({
  merchantId: z.string(),
  merchantName: z.string().optional(),
  status: z.enum(MERCHANT_STATUSES),
  paymentType: z.number().int(),
  gid: nodeIdSchema,
  l1Vid: nodeIdSchema,
  l2Vid: nodeIdSchema,
  l3Vid: nodeIdSchema,
  features: serverFeaturesSchema,
})
export type MerchantListItem = z.infer<typeof merchantListItemSchema>

export const merchantListPageSchema = cursorPageSchema(merchantListItemSchema).extend({
  /** 검색 조건에 맞는 전체 수("검색 결과 N곳"). */
  totalCount: z.number().int().min(0),
})
export type MerchantListPage = z.infer<typeof merchantListPageSchema>

export type MerchantListFilters = {
  /**
   * 앞뒤 공백을 뺀 검색어(최대 50자). MID처럼 보이면(영문으로 시작하는 영문·숫자) MID 앞부분 일치, 아니면 상호 부분 일치.
   * 빈 문자열·생략이면 전체.
   */
  keyword?: string
  status?: MerchantStatus
  /** `featureState`와 함께 쓴다(예: 문자 요청을 쓸 수 있는 가맹점만 = `smsRequest` + `available`). */
  feature?: FeatureKey
  featureState?: FeatureStatus
}

/** 보내는 조건(검색어는 다듬고, 크기는 최대 50). */
export type MerchantListQuery = MerchantListFilters & { cursor: string | null; size: number }

export function fetchMerchants(
  filters: MerchantListFilters,
  { cursor, size = MERCHANT_LIST_MAX_SIZE }: CursorPageParams,
  signal?: AbortSignal,
): Promise<MerchantListPage> {
  const query: MerchantListQuery = {
    keyword: filters.keyword?.trim().slice(0, MERCHANT_KEYWORD_MAX_LENGTH),
    status: filters.status,
    feature: filters.feature,
    featureState: filters.feature ? filters.featureState : undefined,
    cursor,
    size: Math.min(size, MERCHANT_LIST_MAX_SIZE),
  }
  return dummyResponse(merchantListPageSchema, () => buildMerchantPage(query), { signal })
}
