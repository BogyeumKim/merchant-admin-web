import { keepPreviousData, useQuery } from '@tanstack/react-query'

import type { ListTotal } from '@/shared/api'

import { fetchTransactionSummary, type TransactionSummary } from '../api/transaction-api'
import type { TransactionFilters } from '../model/transaction-query'

import { TRANSACTION_QUERY_KEYS } from './query-keys'

/** 목록과 같은 주기로 본다(같은 화면 위 합계 카드). */
const STALE_TIME_MS = 30_000

/**
 * 목록 합계 카드 모양으로: 금액 = 이 기간 승인 − 취소(`netAmount`), 건수 = 승인 건수, 취소 건수는 따로.
 * 합계는 사건 기준(승인·취소 시각)이라 목록 행 수와 다를 수 있어 행 수가 아니라 승인·취소 건수로 보인다.
 */
const toListTotal = (summary: TransactionSummary): ListTotal => ({
  count: summary.approvedCount,
  amount: summary.netAmount,
  canceledCount: summary.canceledCount,
})

/**
 * 금액 조건이 있으면 부르지 않는다: 합계 API가 금액을 받지 않아 목록과 다른 합계가 된다.
 * 조건이 바뀌는 동안 이전 합계를 흐리게 남긴다(목록과 같은 규칙). 정렬은 합계와 무관해 키에서 뺀다.
 */
export function useTransactionSummaryData(filters: TransactionFilters) {
  const summaryFilters: TransactionFilters = { ...filters, sort: undefined }
  return useQuery({
    queryKey: [...TRANSACTION_QUERY_KEYS.summary, summaryFilters],
    queryFn: ({ signal }) => fetchTransactionSummary(summaryFilters, signal),
    enabled: filters.minAmount === undefined && filters.maxAmount === undefined,
    select: toListTotal,
    placeholderData: keepPreviousData,
    staleTime: STALE_TIME_MS,
  })
}
