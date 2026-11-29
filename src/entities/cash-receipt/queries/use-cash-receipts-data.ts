import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query'

import { fetchCashReceipts, type CashReceiptFilters } from '../api/cash-receipt-api'

import { CASH_RECEIPT_QUERY_KEYS } from './query-keys'

/** 발행·취소는 PC에서 일어나므로 화면에 머무는 동안 자주 바뀌지 않는다. */
const STALE_TIME_MS = 30_000

/** 기간을 바꾸면 새 결과가 올 때까지 이전 목록을 흐리게 보여준다(`isPlaceholderData`). */
export function useCashReceiptsData(filters: CashReceiptFilters) {
  return useInfiniteQuery({
    queryKey: [...CASH_RECEIPT_QUERY_KEYS.list, filters],
    queryFn: ({ pageParam, signal }) => fetchCashReceipts(filters, { cursor: pageParam }, signal),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
    placeholderData: keepPreviousData,
    staleTime: STALE_TIME_MS,
  })
}
