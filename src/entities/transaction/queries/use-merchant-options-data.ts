import { useQuery } from '@tanstack/react-query'

import { fetchMerchantOptions } from '../api/merchant-options-api'

import { TRANSACTION_QUERY_KEYS } from './query-keys'

/** 가맹점 구성은 세션 동안 거의 바뀌지 않는다. */
const STALE_TIME_MS = 10 * 60_000

export function useMerchantOptionsData() {
  return useQuery({
    queryKey: TRANSACTION_QUERY_KEYS.merchantOptions,
    queryFn: ({ signal }) => fetchMerchantOptions(signal),
    staleTime: STALE_TIME_MS,
  })
}
