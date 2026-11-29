import { useQuery } from '@tanstack/react-query'

import { fetchTransactions, type TransactionFilters } from '../api/transaction-api'

import { TRANSACTION_QUERY_KEYS } from './query-keys'

/** 거래내역 목록과 같은 주기(같은 거래가 두 곳에서 다르게 보이지 않게). */
const STALE_TIME_MS = 30_000

/** 첫 페이지 `size`건만(거래 탭 첫 화면의 최근 거래). 목록 API를 그대로 쓰고 다음 페이지는 받지 않는다. */
export function useRecentTransactionsData(filters: TransactionFilters, size: number) {
  return useQuery({
    queryKey: [...TRANSACTION_QUERY_KEYS.recent, filters, size],
    queryFn: ({ signal }) => fetchTransactions(filters, { cursor: null, size }, signal),
    staleTime: STALE_TIME_MS,
  })
}
