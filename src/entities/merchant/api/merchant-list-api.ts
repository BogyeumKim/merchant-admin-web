import { z } from 'zod'

import { apiJson, cursorPageSchema, dummyResponse, toQueryString, type CursorPageParams } from '@/shared/api'

import { MERCHANT_STATUSES, type FeatureKey, type FeatureStatus, type MerchantStatus } from '../model/feature-status'

import { buildMerchantPage } from './merchant-dummy'
import { serverFeaturesSchema } from './merchant-features-api'
import { isRealMerchantApi } from './transport'

/**
 * `GET /api/merchants`: 계정 범위 안 가맹점 검색(결제 요청의 가맹점 고르기, 목록 필터의 가맹점 단계, 전체메뉴 가맹점 정보).
 * 화면 쪽 모양은 목록 API 규칙(커서 `{ items, nextCursor }`)에 검색 결과 수 `totalCount`를 더했다.
 * 서버 계약은 지금 **페이지 번호 방식**(`page`, `size`, `totalCount`)이라 이 파일에서 커서로 바꿔 준다(커서 = 다음 페이지 번호,
 * 웹은 해석하지 않는 불투명 문자열로만 넘긴다). 서버가 커서로 바뀌면 `toCursorPage`만 지운다.
 * 서버는 빈 필드를 생략한다.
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

/** 서버 응답(페이지 번호 방식). */
const serverMerchantPageSchema = z.object({
  items: z.array(merchantListItemSchema),
  page: z.number().int().min(0),
  size: z.number().int().min(1),
  totalCount: z.number().int().min(0),
})
export type ServerMerchantPage = z.infer<typeof serverMerchantPageSchema>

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

/** 서버로 보내는 쿼리(페이지 번호는 0부터, 크기는 최대 50). */
export type ServerMerchantQuery = MerchantListFilters & { page: number; size: number }

const toCursorPage = ({ items, page, size, totalCount }: ServerMerchantPage): MerchantListPage => ({
  items,
  nextCursor: (page + 1) * size < totalCount ? String(page + 1) : null,
  totalCount,
})

export async function fetchMerchants(
  filters: MerchantListFilters,
  { cursor, size = MERCHANT_LIST_MAX_SIZE }: CursorPageParams,
  signal?: AbortSignal,
): Promise<MerchantListPage> {
  const params: ServerMerchantQuery = {
    keyword: filters.keyword?.trim().slice(0, MERCHANT_KEYWORD_MAX_LENGTH),
    status: filters.status,
    feature: filters.feature,
    featureState: filters.feature ? filters.featureState : undefined,
    page: cursor === null ? 0 : Number(cursor) || 0,
    size: Math.min(size, MERCHANT_LIST_MAX_SIZE),
  }
  const page = isRealMerchantApi()
    ? await apiJson(`/api/merchants${toQueryString(params)}`, serverMerchantPageSchema, { signal })
    : await dummyResponse(serverMerchantPageSchema, () => buildMerchantPage(params), { signal })
  return toCursorPage(page)
}
