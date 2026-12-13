import { z } from 'zod'

import { apiJson, toQueryString, type CursorPageParams } from '@/shared/api'

import { MERCHANT_STATUSES, type FeatureKey, type FeatureStatus, type MerchantStatus } from '../model/feature-status'

import { fetchMyFeatures, isForbidden, serverFeaturesSchema } from './merchant-features-api'

/**
 * 계정 범위 안 가맹점 검색(결제 요청의 가맹점 고르기, 목록 필터의 가맹점 단계, 전체메뉴 가맹점 정보).
 * 서버 `GET /api/merchants`(그룹 계정 전용, 쿼리 `keyword`·`status`·`feature`·`featureState`·`page`(0부터)·`size`(최대 50),
 * 응답 `{ items, page, size, totalCount }`)를 화면 쪽 커서 모양(`{ items, nextCursor, totalCount }`)으로 바꿔 준다:
 * 커서 = 다음 페이지 번호를 문자열로, `(page + 1) * size < totalCount`일 때만.
 * MID 계정은 이 API가 403 FORBIDDEN이라 `me/features`의 자기 가맹점 1곳으로 같은 모양을 만든다(`fetchAccountFeatureSource`와
 * 같은 403 폴백). 화면은 계정 종류를 모른 채 같은 목록을 쓴다.
 */
export const MERCHANT_LIST_MAX_SIZE = 50
export const MERCHANT_KEYWORD_MAX_LENGTH = 50

/** 계층 id는 형식이 정해지지 않아 문자열로 맞춰 받는다(숫자로 와도 됨). */
const nodeIdSchema = z.coerce.string().optional()

const merchantListItemSchema = z.object({
  merchantId: z.string(),
  merchantName: z.string().optional(),
  status: z.enum(MERCHANT_STATUSES),
  paymentType: z.number().int().optional(),
  gid: nodeIdSchema,
  l1Vid: nodeIdSchema,
  l2Vid: nodeIdSchema,
  l3Vid: nodeIdSchema,
  features: serverFeaturesSchema,
})
export type MerchantListItem = z.infer<typeof merchantListItemSchema>

/** 화면 쪽 모양: 목록 API 규칙(커서 `{ items, nextCursor }`)에 검색 결과 수 `totalCount`("검색 결과 N곳")를 더했다. */
export type MerchantListPage = { items: MerchantListItem[]; nextCursor: string | null; totalCount: number }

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

const serverMerchantPageSchema = z.object({
  items: z.array(merchantListItemSchema),
  page: z.number().int().min(0),
  size: z.number().int().min(1),
  totalCount: z.number().int().min(0),
})

/** 커서는 이 파일이 만든 페이지 번호 문자열이다. 다른 값이면 첫 페이지. */
const toPageNumber = (cursor: string | null) => {
  const page = Number(cursor)
  return Number.isInteger(page) && page > 0 ? page : 0
}

const MID_LIKE = /^[A-Za-z][A-Za-z0-9]*$/

/** MID 계정: 자기 가맹점 1곳을 서버 검색과 같은 조건(검색어·상태·기능 상태)으로 거른다. */
async function fetchOwnMerchantPage(query: MerchantListQuery, signal?: AbortSignal): Promise<MerchantListPage> {
  const own = await fetchMyFeatures(signal)
  const keyword = query.keyword ?? ''
  const matchesKeyword =
    keyword === '' ||
    (MID_LIKE.test(keyword)
      ? own.merchantId.toUpperCase().startsWith(keyword.toUpperCase())
      : (own.merchantName ?? '').includes(keyword))
  const matches =
    matchesKeyword &&
    (query.status === undefined || own.status === query.status) &&
    (query.feature === undefined ||
      query.featureState === undefined ||
      own.features[query.feature] === query.featureState)
  const items: MerchantListItem[] = matches ? [own] : []
  return { items, nextCursor: null, totalCount: items.length }
}

export async function fetchMerchants(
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
  const page = toPageNumber(cursor)
  try {
    const response = await apiJson(
      `/api/merchants${toQueryString({
        keyword: query.keyword,
        status: query.status,
        feature: query.feature,
        featureState: query.featureState,
        page,
        size: query.size,
      })}`,
      serverMerchantPageSchema,
      { signal },
    )
    const hasMore = (response.page + 1) * response.size < response.totalCount
    return {
      items: response.items,
      nextCursor: hasMore ? String(response.page + 1) : null,
      totalCount: response.totalCount,
    }
  } catch (error) {
    if (!isForbidden(error)) throw error
    return fetchOwnMerchantPage(query, signal)
  }
}
