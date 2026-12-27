import { z } from 'zod'

import { apiJson, isApiError } from '@/shared/api'
import { getToken, getUserType } from '@/shared/auth'

import {
  FEATURE_STATUSES,
  MERCHANT_STATUSES,
  resolveAccountFeature,
  type AccountFeatureSource,
  type FeatureSummary,
  type MyFeatures,
} from '../model/feature-status'
import type { AccountScope } from '../model/scope'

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

const launched = z.boolean().catch(false)
/** 출시 스위치. 객체나 값이 빠지거나 틀리면 숨기는 쪽(`false`)으로 본다. */
export const launchFeaturesSchema = z.preprocess(
  (value) => value ?? {},
  z.object({
    smsRequest: launched,
    kakaoRequest: launched,
    keyinRequest: launched,
    cashReceipt: launched,
    cancelRequest: launched,
    prepay: launched,
    transactionMemo: launched,
    notifications: launched,
  }),
)

/** 계정 권한. 서버는 두 응답 모두에 늘 보낸다(main 81f5520). 빠지거나 틀리면 쓸 수 없는 쪽으로 본다. */
const permissionsShape = {
  paymentRequestAllowed: z.boolean().catch(false),
  prepayAllowed: z.boolean().catch(false),
  launchFeatures: launchFeaturesSchema,
}

export const myFeaturesSchema = z.object({
  merchantId: z.string(),
  merchantName: z.string().optional(),
  status: z.enum(MERCHANT_STATUSES),
  /** 계약은 1|2|3|4|6. 새 유형이 와도 화면이 깨지지 않게 정수로 받는다(판단은 서버 몫). */
  paymentType: z.number().int().optional(),
  features: serverFeaturesSchema,
  ...permissionsShape,
}) satisfies z.ZodType<MyFeatures>

const count = z.number().int().min(0).default(0)
/** 상태별 가맹점 수. 네 값의 합은 최상위 totalCount. */
const countsSchema = z.object({ available: count, unavailable: count, suspended: count, notApplicable: count })

export const featureSummarySchema = z.object({
  totalCount: count,
  activeCount: count,
  ...permissionsShape,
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
 * 가맹점 없음은 400 MERCHANT_NOT_FOUND). MID 계정의 가맹점 검색(`fetchMerchants`)은 이것으로 1곳 목록을 만든다.
 */
export function fetchMyFeatures(signal?: AbortSignal): Promise<MyFeatures> {
  return apiJson('/api/merchants/me/features', myFeaturesSchema, { signal })
}

/** 기능별 상태별 가맹점 수와 계정의 결제 요청 권한(MID 말고 모든 계정, MID는 403 FORBIDDEN). */
export function fetchFeatureSummary(signal?: AbortSignal): Promise<FeatureSummary> {
  return apiJson('/api/merchants/features/summary', featureSummarySchema, { signal })
}

const isForbidden = (error: unknown) => isApiError(error) && error.status === 403 && error.code === 'FORBIDDEN'

/**
 * MID 계정용 API와 그 밖의 계정용 API 중 맞는 것을 부른다. 근거는 액세스 토큰의 userType 클레임(`getUserType`)이다.
 * 서버 의견: "액세스 토큰은 관례상 클라이언트에게 불투명한 값이라 이 클레임은 화면 분기용 보조 수단이다.
 * 권한은 서버가 판단하고, 어긋나면 403 폴백으로 맞춘다."
 * - 클레임 1(MID) → `single`, 그 밖의 유효한 값 → `group`. 클레임이 없거나 읽을 수 없으면 `single`부터.
 * - 고른 API가 403 FORBIDDEN이면 반대쪽으로 **한 번만** 넘어간다(양방향). 두 번째 실패는 그대로 오류 상태.
 * - 이 403은 정상 분기라 오류 보고가 나가지 않는다(`apiJson`이 앱에 넘기는 403은 UPDATE_REQUIRED뿐이고,
 *   여기서 잡은 오류는 쿼리 오류가 되지 않는다).
 */
export async function callByAccount<T>(
  single: () => Promise<T>,
  group: () => Promise<T>,
  signal?: AbortSignal,
): Promise<T> {
  // 클레임은 토큰에서 읽는다. 토큰 전에 읽으면 늘 null이다.
  await getToken(signal)
  const userType = getUserType()
  const [first, fallback] = userType === null || userType === 1 ? [single, group] : [group, single]
  try {
    return await first()
  } catch (error) {
    if (!isForbidden(error)) throw error
    return fallback()
  }
}

/** 계정에 맞는 기능 상태: MID는 me/features, 그 밖은 summary. */
export function fetchAccountFeatureSource(signal?: AbortSignal): Promise<AccountFeatureSource> {
  return callByAccount<AccountFeatureSource>(
    async () => ({ kind: 'single', data: await fetchMyFeatures(signal) }),
    async () => ({ kind: 'group', data: await fetchFeatureSummary(signal) }),
    signal,
  )
}

/** 계정 범위 중 실제 서버 값으로 쓰는 부분. 탐색 단계는 서버 계약 전이라 더미다. */
export type AccountAccess = Omit<AccountScope, 'levels'>

/**
 * 계정 권한·가맹점 수·이름과 기능 상태. 서버가 정한 값만 쓴다(계정 종류로 판단하지 않는다).
 * 서버는 가맹점 고르기 목록(`fetchMerchants`)과 같은 규칙으로 세므로, 여기서 쓸 수 있는 채널은 고를 가맹점이 있다.
 */
export async function fetchAccountAccess(signal?: AbortSignal): Promise<AccountAccess> {
  const source = await fetchAccountFeatureSource(signal)
  const { paymentRequestAllowed, prepayAllowed, launchFeatures } = source.data
  const own = source.kind === 'single' ? source.data : null
  const paymentType = own?.paymentType
  return {
    // 상호가 비었으면 앱 홈처럼 MID를 이름으로 쓴다.
    displayName: own && (own.merchantName?.trim() ? own.merchantName : own.merchantId),
    merchantCount: source.kind === 'single' ? 1 : source.data.totalCount,
    paymentRequestAllowed,
    prepayAllowed,
    launchFeatures,
    // 여러 곳의 결제 유형은 응답에 없다. 비워 두면 "이용 불가" 안내가 유형을 말하지 않는 문구가 된다.
    paymentTypes: paymentType === undefined ? [] : [paymentType],
    features: {
      smsRequest: resolveAccountFeature(source, 'smsRequest').status,
      kakaoRequest: resolveAccountFeature(source, 'kakaoRequest').status,
      keyinRequest: resolveAccountFeature(source, 'keyinRequest').status,
      cashReceipt: resolveAccountFeature(source, 'cashReceipt').status,
      cancelRequest: resolveAccountFeature(source, 'cancelRequest').status,
    },
  }
}
