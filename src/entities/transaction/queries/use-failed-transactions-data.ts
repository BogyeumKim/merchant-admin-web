import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query'

import { fetchFailedTransactions, type FailedTransactionFilters } from '../api/failed-transaction-api'

import { TRANSACTION_QUERY_KEYS } from './query-keys'

const STALE_TIME_MS = 30_000

export function useFailedTransactionsData(filters: FailedTransactionFilters) {
  return useInfiniteQuery({
    queryKey: [...TRANSACTION_QUERY_KEYS.failedList, filters],
    queryFn: ({ pageParam, signal }) => fetchFailedTransactions(filters, { cursor: pageParam }, signal),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
    placeholderData: keepPreviousData,
    staleTime: STALE_TIME_MS,
  })
}
