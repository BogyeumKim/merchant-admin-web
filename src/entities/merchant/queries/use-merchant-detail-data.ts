import { useQuery } from '@tanstack/react-query'

import { fetchMerchant } from '../api/merchant-detail-api'

import { MERCHANT_QUERY_KEYS } from './query-keys'

/** 가맹점 정보는 자주 바뀌지 않는다. 다시 들어오면 캐시를 먼저 보여 주고 1분이 지났으면 새로 받는다. */
const STALE_TIME_MS = 60_000

/** 가맹점 한 곳의 상세(상호·MID·상태·결제 유형·결제 서비스 상태). */
export function useMerchantDetailData(mid: string) {
  return useQuery({
    queryKey: MERCHANT_QUERY_KEYS.detail(mid),
    queryFn: ({ signal }) => fetchMerchant(mid, signal),
    staleTime: STALE_TIME_MS,
  })
}
