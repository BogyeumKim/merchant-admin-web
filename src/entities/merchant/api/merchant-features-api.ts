import { z } from 'zod'

import { apiJson, isApiError } from '@/shared/api'
import { getToken, getUserType } from '@/shared/auth'

import {
  FEATURE_STATUSES,
  MERCHANT_STATUSES,
  type AccountFeatureSource,
  type FeatureSummary,
  type MyFeatures,
} from '../model/feature-status'

/**
 * 모르는 상태 값(서버에 새 상태가 생긴 경우)은 화면 전체를 실패시키지 않고 `unavailable`(흐리게 + 문의 안내)로 받는다.
 * 키가 빠진 경우도 같다(서버는 빈 필드를 생략한다).
 */
export const featureStatusSchema = z.enum(FEATURE_STATUSES).catch('unavailable')

export const serverFeaturesSchema = z.object({
  smsRequest: featureStatusSchema,
  kakaoRequest: featureStatusSchema,
  keyinRequest: featureStatusSchema,
  cashReceipt: featureStatusSchema,
  cancelRequest: featureStatusSchema,
})

export const myFeaturesSchema = z.object({
  merchantId: z.string(),
  merchantName: z.string().optional(),
  status: z.enum(MERCHANT_STATUSES),
  /** 계약은 1|2|3|4|6. 새 유형이 와도 화면이 깨지지 않게 정수로 받는다(판단은 서버 몫). */
  paymentType: z.number().int().optional(),
  features: serverFeaturesSchema,
  paymentRequestAllowed: z.boolean().optional(),
}) satisfies z.ZodType<MyFeatures>

const count = z.number().int().min(0).default(0)
/** 상태별 가맹점 수. 네 값의 합은 최상위 totalCount. */
const countsSchema = z.object({ available: count, unavailable: count, suspended: count, notApplicable: count })

export const featureSummarySchema = z.object({
  totalCount: count,
  activeCount: count,
  // 서버는 늘 보낸다(main f41dd23). 빠지거나 틀리면 보낼 수 없는 쪽으로 본다.
  paymentRequestAllowed: z.boolean().catch(false),
  features: z.object({
    smsRequest: countsSchema,
    kakaoRequest: countsSchema,
    keyinRequest: countsSchema,
    cashReceipt: countsSchema,
    cancelRequest: countsSchema,
  }),
}) satisfies z.ZodType<FeatureSummary>

/**
 * MID 계정의 자기 가맹점 1곳과 기능 상태: `GET /api/merchants/me/features`(MID 계정 전용, 다른 계정은 403 FORBIDDEN,
 * 가맹점 없음은 400 MERCHANT_NOT_FOUND). 가맹점 검색(`fetchMerchants`)이 403이면 이것으로 1곳 목록을 만든다.
 */
export function fetchMyFeatures(signal?: AbortSignal): Promise<MyFeatures> {
  return apiJson('/api/merchants/me/features', myFeaturesSchema, { signal })
}

/** 기능별 상태별 가맹점 수와 계정의 결제 요청 권한(MID 말고 모든 계정, MID는 403 FORBIDDEN). */
export function fetchFeatureSummary(signal?: AbortSignal): Promise<FeatureSummary> {
  return apiJson('/api/merchants/features/summary', featureSummarySchema, { signal })
}

export const isForbidden = (error: unknown) => isApiError(error) && error.status === 403 && error.code === 'FORBIDDEN'

const single = async (signal?: AbortSignal): Promise<AccountFeatureSource> => ({
  kind: 'single',
  data: await fetchMyFeatures(signal),
})
const group = async (signal?: AbortSignal): Promise<AccountFeatureSource> => ({
  kind: 'group',
  data: await fetchFeatureSummary(signal),
})

/**
 * 계정 유형에 맞는 기능 상태 API를 고르는 함수. 근거는 액세스 토큰의 userType 클레임(`getUserType`)이다.
 * 서버 의견: "액세스 토큰은 관례상 클라이언트에게 불투명한 값이라 이 클레임은 화면 분기용 보조 수단이다.
 * 권한은 서버가 판단하고, 어긋나면 403 폴백으로 맞춘다."
 * - 클레임 1(MID) → me/features, 그 밖의 유효한 값 → summary. 클레임이 없거나 읽을 수 없으면 me/features부터.
 * - 고른 API가 403 FORBIDDEN이면 반대쪽으로 **한 번만** 넘어간다(양방향). 두 번째 실패는 그대로 오류 상태.
 * - 이 403은 정상 분기라 오류 보고가 나가지 않는다(`apiJson`이 앱에 넘기는 403은 UPDATE_REQUIRED뿐이고,
 *   여기서 잡은 오류는 쿼리 오류가 되지 않는다).
 */
export async function fetchAccountFeatureSource(signal?: AbortSignal): Promise<AccountFeatureSource> {
  // 클레임은 토큰에서 읽는다. 토큰 전에 읽으면 늘 null이다.
  await getToken(signal)
  const userType = getUserType()
  const [first, fallback] = userType === null || userType === 1 ? [single, group] : [group, single]
  try {
    return await first(signal)
  } catch (error) {
    if (!isForbidden(error)) throw error
    return fallback(signal)
  }
}

/**
 * 이 계정이 결제 요청을 보낼 수 있는지. 서버가 정한 값만 쓴다(계정 종류로 판단하지 않는다).
 * `me/features`에 값이 없으면(이 필드를 넣기 전 서버) 보낼 수 있다고 본다: 그 서버는 MID 계정을 늘 허용한다.
 * TODO(서버 배포 뒤): 모든 서버가 값을 보내면 `?? true`와 스키마의 optional을 지운다.
 */
export async function fetchPaymentRequestAllowed(signal?: AbortSignal): Promise<boolean> {
  const source = await fetchAccountFeatureSource(signal)
  return source.data.paymentRequestAllowed ?? true
}
