/**
 * 가맹점 기능 상태 모델(서버 계약 main bbf8563, docs/references.md 15·16절).
 * 판단은 서버가 하고 웹은 상태를 그리기만 한다. 웹이 계산하는 것은 여러 가맹점을 합친 "범위 단위 상태" 하나뿐이다
 * (`combineFeatureCounts`). 클라이언트 판단은 표시용이다: 실제 허용은 서버가 토큰으로 판단한다.
 */

/** 서버가 내려주는 기능 키. 메뉴의 `requires`도 이 키를 쓴다. */
export const FEATURE_KEYS = ['smsRequest', 'kakaoRequest', 'keyinRequest', 'cashReceipt', 'cancelRequest'] as const
export type FeatureKey = (typeof FEATURE_KEYS)[number]

/**
 * 출시 스위치(서버 설정 `launchFeatures`). 실제 자료를 줄 수 없는 기능을 통째로 숨겼다가 하나씩 연다.
 * 가맹점 기능 상태·계정 권한과 별개이고, 셋이 모두 허용일 때만 열린다. 값이 없거나 못 받으면 숨긴다.
 */
export const LAUNCH_KEYS = [...FEATURE_KEYS, 'prepay', 'transactionMemo', 'notifications'] as const
export type LaunchKey = (typeof LAUNCH_KEYS)[number]

/**
 * - available: 쓸 수 있음
 * - unavailable: 신청하지 않음·꺼짐(영업담당자 문의) → 배지 "미사용"
 * - suspended: 가맹점 정지 → 배지 "이용 정지"
 * - notApplicable: 결제 방식상 쓰지 않는 기능 → 배지 "이용 불가"(숨기지 않는다)
 * 막힌 메뉴도 목록에 그대로 두고 아이콘만 흐리게 + 배지 + 이유 시트로 보여 준다(entities/menu).
 */
export const FEATURE_STATUSES = ['available', 'unavailable', 'suspended', 'notApplicable'] as const
export type FeatureStatus = (typeof FEATURE_STATUSES)[number]

/**
 * 화면이 보는 상태: 가맹점 기능 상태 + 계정 권한으로 막힘(`accountNotAllowed`) + 아직 열지 않은 기능(`notLaunched`).
 * 뒤의 둘은 메뉴를 숨기고, 주소로 열면 안내한다. 셋은 서버에서 다른 값으로 온다.
 */
export type AccessStatus = FeatureStatus | 'accountNotAllowed' | 'notLaunched'

export const MERCHANT_STATUSES = ['active', 'suspended'] as const
export type MerchantStatus = (typeof MERCHANT_STATUSES)[number]

/**
 * 결제 유형(payment_type). 1 단말기, 2 키오스크, 3 키인, 4 온라인 인증결제, 6 간편결제.
 * 서버 응답은 새 유형이 와도 깨지지 않게 정수(`PaymentType`)로 받고, 이름표가 있는 값만 `PAY_TYPE_CODES`다.
 */
export type PaymentType = number
export const PAY_TYPE_CODES = [1, 2, 3, 4, 6] as const
export type PaymentTypeCode = (typeof PAY_TYPE_CODES)[number]
export const isPaymentTypeCode = (value: number | undefined): value is PaymentTypeCode =>
  PAY_TYPE_CODES.some((code) => code === value)

/** `GET /api/merchants/me/features`(MID 계정). */
export type MyFeatures = {
  merchantId: string
  merchantName?: string | undefined
  status: MerchantStatus
  /** 서버는 값이 없으면 필드를 뺀다. */
  paymentType?: PaymentType | undefined
  features: Record<FeatureKey, FeatureStatus>
  /** 계정 권한(가맹점 기능 상태가 아니다, `AccountPermissions`). */
  paymentRequestAllowed: boolean
  prepayAllowed: boolean
  launchFeatures: Record<LaunchKey, boolean>
}

/** 기능 하나의 상태별 가맹점 수. 네 값의 합은 최상위 totalCount. */
export type FeatureStatusCounts = Record<FeatureStatus, number>

/** `GET /api/merchants/features/summary`(그룹 계정). */
export type FeatureSummary = {
  totalCount: number
  activeCount: number
  /** 계정 권한(가맹점 기능 상태가 아니다, `AccountPermissions`). */
  paymentRequestAllowed: boolean
  prepayAllowed: boolean
  launchFeatures: Record<LaunchKey, boolean>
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
 * 여러 가맹점의 상태를 범위 하나의 상태로 합치는 **유일한** 규칙(상태별 가맹점 수 → 상태).
 *   1. available ≥ 1 → available(하나라도 쓰면 활성)
 *   2. 전부 notApplicable(가맹점 0곳 포함) → notApplicable
 *   3. unavailable 0 이고 suspended ≥ 1 → suspended(쓸 수 있는 곳이 모두 정지)
 *   4. 그 밖 → unavailable
 */
export function combineFeatureCounts(counts: FeatureStatusCounts): FeatureStatus {
  const total = counts.available + counts.unavailable + counts.suspended + counts.notApplicable
  if (counts.available >= 1) return 'available'
  if (counts.notApplicable === total) return 'notApplicable'
  if (counts.unavailable === 0 && counts.suspended >= 1) return 'suspended'
  return 'unavailable'
}

/** 가맹점별 상태 목록을 합친다(`combineFeatureCounts`와 같은 규칙). */
export function combineFeatureStatuses(statuses: readonly FeatureStatus[]): FeatureStatus {
  const counts: FeatureStatusCounts = { available: 0, unavailable: 0, suspended: 0, notApplicable: 0 }
  for (const status of statuses) counts[status] += 1
  return combineFeatureCounts(counts)
}

/**
 * TODO(서버 계약 변경 예정): 계정 종류(userType)별 API(me/features·summary) 응답을 합치는 이전 경로.
 * 화면은 범위 데이터(`AccountScope.features`)만 보고, 그중 결제 요청 기능 상태를 `fetchAccountAccess`가 이 함수로 만든다.
 * 새 계약이 나오면 이 함수와 아래 타입을 지운다.
 */
export function resolveAccountFeature(source: AccountFeatureSource, key: FeatureKey): AccountFeature {
  if (source.kind === 'single') return { status: source.data.features[key], availableCount: null }

  const counts = source.data.features[key]
  const status = combineFeatureCounts(counts)
  return { status, availableCount: status === 'available' ? counts.available : null }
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
