import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query'

import {
  fetchFailedTransactions,
  fetchFailedTransactionSummary,
  type FailedTransactionFilters,
} from '../api/failed-transaction-api'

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

/** 목록과 같은 조건의 건수. 정렬은 합계와 무관해 키에서 뺀다. */
export function useFailedTransactionSummaryData(filters: FailedTransactionFilters) {
  const summaryFilters: FailedTransactionFilters = { ...filters, sort: undefined }
  return useQuery({
    queryKey: [...TRANSACTION_QUERY_KEYS.failedList, 'summary', summaryFilters],
    queryFn: ({ signal }) => fetchFailedTransactionSummary(summaryFilters, signal),
    placeholderData: keepPreviousData,
    staleTime: STALE_TIME_MS,
  })
}
