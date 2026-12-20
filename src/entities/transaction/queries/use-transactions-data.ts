import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query'

import { fetchTransactions } from '../api/transaction-api'
import type { TransactionFilters } from '../model/transaction-query'

import { TRANSACTION_QUERY_KEYS } from './query-keys'

/** 새 거래가 계속 들어오지만 사장님이 들어와서 보는 화면이라 짧게 둔다. */
const STALE_TIME_MS = 30_000

/** 필터를 바꾸는 동안 이전 목록을 흐리게 남긴다(`isPlaceholderData`). */
export function useTransactionsData(filters: TransactionFilters) {
  return useInfiniteQuery({
    queryKey: [...TRANSACTION_QUERY_KEYS.list, filters],
    queryFn: ({ pageParam, signal }) => fetchTransactions(filters, { cursor: pageParam }, signal),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
    placeholderData: keepPreviousData,
    staleTime: STALE_TIME_MS,
  })
}
