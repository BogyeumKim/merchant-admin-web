import { keepPreviousData, useQuery } from '@tanstack/react-query'

import { fetchTransactionSummary, type TransactionFilters } from '../api/transaction-api'

import { TRANSACTION_QUERY_KEYS } from './query-keys'

/** 목록과 같은 주기로 본다(합계와 목록이 어긋나 보이지 않게). */
const STALE_TIME_MS = 30_000

export function useTransactionSummaryData(filters: TransactionFilters) {
  return useQuery({
    queryKey: [...TRANSACTION_QUERY_KEYS.summary, filters],
    queryFn: ({ signal }) => fetchTransactionSummary(filters, signal),
    placeholderData: keepPreviousData,
    staleTime: STALE_TIME_MS,
  })
}
