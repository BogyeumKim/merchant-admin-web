import { useQuery } from '@tanstack/react-query'

import { fetchAccountFeatureSource } from '../api/merchant-features-api'
import { resolveAccountFeatures } from '../model/feature-status'

import { MERCHANT_QUERY_KEYS } from './query-keys'

/** 기능 상태는 로그인 세션 동안 거의 바뀌지 않는다. */
const STALE_TIME_MS = 10 * 60_000

/**
 * 계정 단위 기능 상태(이전 계약: JWT userType으로 me/features·summary 중 하나를 고른다).
 * TODO(서버 계약 변경 예정): 화면은 지금 `useAccountScopeData`(더미)만 쓴다. 이 훅과 `fetchAccountFeatureSource`는
 * 실제 API 호출 코드를 참고용으로 남겨 둔 것이다(index.ts에서 내보내지 않는다). 새 계약이 나오면 지운다.
 */
export function useAccountFeaturesData() {
  return useQuery({
    queryKey: MERCHANT_QUERY_KEYS.accountFeatures,
    queryFn: ({ signal }) => fetchAccountFeatureSource(signal),
    select: resolveAccountFeatures,
    staleTime: STALE_TIME_MS,
  })
}
