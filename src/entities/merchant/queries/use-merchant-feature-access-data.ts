import { useQuery } from '@tanstack/react-query'

import { fetchMerchantFeatureAccess } from '../api/merchant-features-api'

import { MERCHANT_QUERY_KEYS } from './query-keys'

/** 기능 사용 여부는 로그인 세션 동안 거의 바뀌지 않는다. */
const STALE_TIME_MS = 10 * 60_000

export function useMerchantFeatureAccessData() {
  return useQuery({
    queryKey: MERCHANT_QUERY_KEYS.featureAccess,
    queryFn: ({ signal }) => fetchMerchantFeatureAccess({ signal }),
    staleTime: STALE_TIME_MS,
  })
}
