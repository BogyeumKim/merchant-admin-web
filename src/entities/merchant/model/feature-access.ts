/**
 * 가맹점별 부가 기능 사용 여부(레거시 `sms_flg` 등). 지금은 더미이며 나중에 서버 데이터로 받는다.
 * 클라이언트 판단은 표시용일 뿐 보안 경계가 아니다: 실제 허용 여부는 서버가 토큰으로 판단한다.
 */
export const MERCHANT_FEATURES = ['sms', 'kakao', 'cashReceipt'] as const
export type MerchantFeature = (typeof MERCHANT_FEATURES)[number]

/** available: 사용 중 · notSubscribed: 신청 안 함 · suspended: 이용 중지 */
export const FEATURE_STATUSES = ['available', 'notSubscribed', 'suspended'] as const
export type FeatureStatus = (typeof FEATURE_STATUSES)[number]

/** 가맹점 하나의 기능 상태. */
export type MerchantFeatureFlags = Record<MerchantFeature, FeatureStatus>

/** 로그인 계정이 볼 수 있는 가맹점들의 기능 상태. 단일 가맹점 계정이면 한 개, 그룹 계정(타입 0,2,3,4,5,9)이면 여러 개. */
export type MerchantFeatureAccess = {
  merchants: MerchantFeatureFlags[]
}

/**
 * 계정 단위 기능 상태를 정하는 **유일한** 함수.
 * - 가맹점 중 하나라도 쓰면 `available`(그룹 계정 규칙, 단일 가맹점도 같은 규칙으로 처리된다)
 * - 아무도 안 쓰고 하나라도 중지면 `suspended`(고객센터 재개 안내가 더 구체적이다)
 * - 그 외(가맹점 없음 포함) `notSubscribed`
 */
export function resolveFeatureStatus(access: MerchantFeatureAccess, feature: MerchantFeature): FeatureStatus {
  const statuses = access.merchants.map((merchant) => merchant[feature])
  if (statuses.includes('available')) return 'available'
  if (statuses.includes('suspended')) return 'suspended'
  return 'notSubscribed'
}
