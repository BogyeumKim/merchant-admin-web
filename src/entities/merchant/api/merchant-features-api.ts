import { z } from 'zod'

import { dummyResponse, isApiError } from '@/shared/api'
import { getToken, getUserType } from '@/shared/auth'

import {
  FEATURE_STATUSES,
  MERCHANT_STATUSES,
  type AccountFeatureSource,
  type FeatureSummary,
  type MyFeatures,
} from '../model/feature-status'

import { buildFeatureSummary, buildMyFeatures } from './merchant-dummy'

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
  paymentType: z.number().int(),
  features: serverFeaturesSchema,
}) satisfies z.ZodType<MyFeatures>

const count = z.number().int().min(0).default(0)
/** 상태별 가맹점 수. 네 값의 합은 최상위 totalCount. */
const countsSchema = z.object({ available: count, unavailable: count, suspended: count, notApplicable: count })

export const featureSummarySchema = z.object({
  totalCount: count,
  activeCount: count,
  features: z.object({
    smsRequest: countsSchema,
    kakaoRequest: countsSchema,
    keyinRequest: countsSchema,
    cashReceipt: countsSchema,
    cancelRequest: countsSchema,
  }),
}) satisfies z.ZodType<FeatureSummary>

/**
 * 가맹점 하나의 기능 상태. 서버 계약 전 화면은 더미만 쓴다.
 * TODO(서버 계약): `GET /api/merchants/me/features`(MID 계정 전용, 다른 계정은 403 FORBIDDEN, 가맹점 없음은
 * 400 MERCHANT_NOT_FOUND)를 붙일 때 아래 한 줄을 `apiJson('/api/merchants/me/features', myFeaturesSchema, { signal })`로 바꾼다.
 * 더미는 지연 0: 메뉴 목록은 이 값 없이 그리지 않으므로(흐림·숨김이 바뀌어 보임) 빈 화면을 만들지 않는다.
 */
export function fetchMyFeatures(signal?: AbortSignal): Promise<MyFeatures> {
  return dummyResponse(myFeaturesSchema, buildMyFeatures, { signal, delayMs: 0 })
}

/**
 * 기능별 상태별 가맹점 수. 서버 계약 전 화면은 더미만 쓴다.
 * TODO(서버 계약): `GET /api/merchants/features/summary`(그룹 계정 전용, MID는 403, 범위가 없는 계정은 모든 값이 0)를 붙일 때
 * 아래 한 줄을 `apiJson('/api/merchants/features/summary', featureSummarySchema, { signal })`로 바꾼다.
 */
export function fetchFeatureSummary(signal?: AbortSignal): Promise<FeatureSummary> {
  return dummyResponse(featureSummarySchema, buildFeatureSummary, { signal, delayMs: 0 })
}

const isForbidden = (error: unknown) => isApiError(error) && error.status === 403 && error.code === 'FORBIDDEN'

const single = async (signal?: AbortSignal): Promise<AccountFeatureSource> => ({
  kind: 'single',
  data: await fetchMyFeatures(signal),
})
const group = async (signal?: AbortSignal): Promise<AccountFeatureSource> => ({
  kind: 'group',
  data: await fetchFeatureSummary(signal),
})

/**
 * TODO(서버 계약 변경 예정): 화면은 이 함수를 부르지 않는다(계정 종류로 화면을 나누지 않는다, `fetchAccountScope` 참고).
 * 실제 API 호출 코드라 지우지 않고 남겨 둔다. 새 계약이 나오면 지운다.
 *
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
