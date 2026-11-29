import { useQuery } from '@tanstack/react-query'

import { fetchFailedTransaction } from '../api/failed-transaction-api'

import { TRANSACTION_QUERY_KEYS } from './query-keys'

/** 실패 기록은 바뀌지 않는다. */
const STALE_TIME_MS = 5 * 60_000

export function useFailedTransactionData(id: string) {
  return useQuery({
    queryKey: TRANSACTION_QUERY_KEYS.failedDetail(id),
    queryFn: ({ signal }) => fetchFailedTransaction(id, signal),
    staleTime: STALE_TIME_MS,
  })
}
