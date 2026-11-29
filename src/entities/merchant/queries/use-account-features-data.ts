import { useQuery } from '@tanstack/react-query'

import { fetchAccountFeatureSource } from '../api/merchant-features-api'
import { resolveAccountFeatures } from '../model/feature-status'

import { MERCHANT_QUERY_KEYS } from './query-keys'

/** 기능 상태는 로그인 세션 동안 거의 바뀌지 않는다. */
const STALE_TIME_MS = 10 * 60_000

/** 계정 단위 기능 상태. 원본 응답(MID/그룹)을 `resolveAccountFeatures`로 한 모양으로 바꿔 준다. */
export function useAccountFeaturesData() {
  return useQuery({
    queryKey: MERCHANT_QUERY_KEYS.accountFeatures,
    queryFn: ({ signal }) => fetchAccountFeatureSource(signal),
    select: resolveAccountFeatures,
    staleTime: STALE_TIME_MS,
  })
}
