/**
 * 가맹점 기능 상태 모델(서버 계약 main bbf8563, docs/references.md 15·16절).
 * 판단은 서버가 하고 웹은 상태를 그리기만 한다. 웹이 계산하는 것은 그룹 계정의 "계정 단위 상태" 하나뿐이다.
 * 클라이언트 판단은 표시용이다: 실제 허용은 서버가 토큰으로 판단한다.
 */

/** 서버가 내려주는 기능 키. 메뉴의 `requires`도 이 키를 쓴다. */
export const FEATURE_KEYS = ['smsRequest', 'kakaoRequest', 'keyinRequest', 'cashReceipt', 'cancelRequest'] as const
export type FeatureKey = (typeof FEATURE_KEYS)[number]

/**
 * - available: 쓸 수 있음
 * - unavailable: 신청하지 않음·꺼짐(영업담당자 문의) → 흐리게
 * - suspended: 가맹점 정지 → 흐리게 + 정지 안내
 * - notApplicable: 결제 방식상 쓰지 않는 기능 → 숨김
 */
export const FEATURE_STATUSES = ['available', 'unavailable', 'suspended', 'notApplicable'] as const
export type FeatureStatus = (typeof FEATURE_STATUSES)[number]

export const MERCHANT_STATUSES = ['active', 'suspended'] as const
export type MerchantStatus = (typeof MERCHANT_STATUSES)[number]

/** 결제 유형(payment_type). 1 단말기, 2 키오스크, 3 키인, 4 온라인 인증결제, 6 간편결제. */
export type PaymentType = number

/** `GET /api/merchants/me/features`(MID 계정). */
export type MyFeatures = {
  merchantId: string
  merchantName?: string | undefined
  status: MerchantStatus
  paymentType: PaymentType
  features: Record<FeatureKey, FeatureStatus>
}

/** 기능 하나의 상태별 가맹점 수. 네 값의 합은 최상위 totalCount. */
export type FeatureStatusCounts = Record<FeatureStatus, number>

/** `GET /api/merchants/features/summary`(그룹 계정). */
export type FeatureSummary = {
  totalCount: number
  activeCount: number
  features: Record<FeatureKey, FeatureStatusCounts>
}

/** 계정 유형에 따라 받은 원본 응답. */
export type AccountFeatureSource = { kind: 'single'; data: MyFeatures } | { kind: 'group'; data: FeatureSummary }

export type AccountFeature = {
  status: FeatureStatus
  /** 그룹 계정에서 이 기능을 쓸 수 있는 가맹점 수. 단일 가맹점이면 `null`. */
  availableCount: number | null
}

export type AccountFeatures = {
  kind: 'single' | 'group'
  /** 계정 범위 안 가맹점 수(단일이면 1). */
  merchantCount: number
  features: Record<FeatureKey, AccountFeature>
}

/**
 * 계정 단위 기능 상태를 정하는 **유일한** 함수.
 * - 단일 가맹점: 서버 값을 그대로 쓴다.
 * - 그룹 계정(상태별 가맹점 수):
 *   1. available ≥ 1 → available + "N곳에서 쓸 수 있어요"(하나라도 쓰면 활성)
 *   2. 전부 notApplicable(가맹점 0곳 포함) → notApplicable(숨김)
 *   3. unavailable 0 이고 suspended ≥ 1 → suspended(쓸 수 있는 곳이 모두 정지)
 *   4. 그 밖 → unavailable
 */
export function resolveAccountFeature(source: AccountFeatureSource, key: FeatureKey): AccountFeature {
  if (source.kind === 'single') return { status: source.data.features[key], availableCount: null }

  const counts = source.data.features[key]
  if (counts.available >= 1) return { status: 'available', availableCount: counts.available }
  if (counts.notApplicable === source.data.totalCount) return { status: 'notApplicable', availableCount: null }
  if (counts.unavailable === 0 && counts.suspended >= 1) return { status: 'suspended', availableCount: null }
  return { status: 'unavailable', availableCount: null }
}

export function resolveAccountFeatures(source: AccountFeatureSource): AccountFeatures {
  const features = Object.fromEntries(FEATURE_KEYS.map((key) => [key, resolveAccountFeature(source, key)])) as Record<
    FeatureKey,
    AccountFeature
  >
  return {
    kind: source.kind,
    merchantCount: source.kind === 'single' ? 1 : source.data.totalCount,
    features,
  }
}
