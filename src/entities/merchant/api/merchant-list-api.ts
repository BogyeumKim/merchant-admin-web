import { z } from 'zod'

import { apiJson, dummyResponse, toQueryString } from '@/shared/api'

import { MERCHANT_STATUSES, type FeatureKey, type FeatureStatus, type MerchantStatus } from '../model/feature-status'

import { buildMerchantPage } from './merchant-dummy'
import { serverFeaturesSchema } from './merchant-features-api'
import { isRealMerchantApi } from './transport'

/**
 * `GET /api/merchants`: 계정 범위 안 가맹점 목록(그룹 계정의 범위 선택기·요청 기능의 가맹점 선택 시트가 쓴다).
 * 이번에는 타입과 요청 함수만 둔다. 화면은 다음 작업(가맹점 선택기)에서 붙인다.
 * 다른 목록과 달리 **페이지 번호 방식**이다(서버 계약). 서버는 빈 필드를 생략한다.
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

export const merchantListPageSchema = z.object({
  items: z.array(merchantListItemSchema),
  page: z.number().int().min(0),
  size: z.number().int().min(1),
  totalCount: z.number().int().min(0),
})
export type MerchantListPage = z.infer<typeof merchantListPageSchema>

export type MerchantListParams = {
  /** 상호·MID 부분 일치, 최대 50자 */
  keyword?: string
  status?: MerchantStatus
  /** 서버는 feature와 featureState를 함께 받는다(예: 문자 요청을 쓸 수 있는 가맹점만). */
  feature?: { key: FeatureKey; state: FeatureStatus }
  /** 0부터 */
  page: number
  /** 최대 50 */
  size: number
}

export function fetchMerchants(params: MerchantListParams, signal?: AbortSignal): Promise<MerchantListPage> {
  const query = toQueryString({
    keyword: params.keyword?.trim().slice(0, MERCHANT_KEYWORD_MAX_LENGTH),
    status: params.status,
    feature: params.feature?.key,
    featureState: params.feature?.state,
    page: params.page,
    size: Math.min(params.size, MERCHANT_LIST_MAX_SIZE),
  })
  return isRealMerchantApi()
    ? apiJson(`/api/merchants${query}`, merchantListPageSchema, { signal })
    : dummyResponse(merchantListPageSchema, () => buildMerchantPage(params), { signal })
}
