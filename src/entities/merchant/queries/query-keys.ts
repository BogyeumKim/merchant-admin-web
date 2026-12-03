export const MERCHANT_QUERY_KEYS = {
  all: ['merchant'] as const,
  accountScope: ['merchant', 'accountScope'] as const,
  /** TODO(서버 계약 변경 예정): 이전 계약(`useAccountFeaturesData`) 전용. 새 계약이 나오면 지운다. */
  accountFeatures: ['merchant', 'accountFeatures'] as const,
  list: ['merchant', 'list'] as const,
  detail: (mid: string) => ['merchant', 'detail', mid] as const,
  settlementInfo: (mid: string) => ['merchant', 'settlementInfo', mid] as const,

  scopeNodes: ['merchant', 'scopeNodes'] as const,
}
