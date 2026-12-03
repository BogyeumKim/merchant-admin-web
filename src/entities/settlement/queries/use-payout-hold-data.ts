import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query'

import { fetchPayoutHolds, type PayoutHoldFilters } from '../api/payout-hold-api'

import { SETTLEMENT_QUERY_KEYS } from './query-keys'

/** 보류는 해제 처리 때만 바뀐다. 정산 목록과 같은 주기로 둔다. */
const STALE_TIME_MS = 60_000

export function usePayoutHoldsData(filters: PayoutHoldFilters) {
  return useInfiniteQuery({
    queryKey: [...SETTLEMENT_QUERY_KEYS.payoutHolds, filters],
    queryFn: ({ pageParam, signal }) => fetchPayoutHolds(filters, { cursor: pageParam }, signal),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
    // 필터를 바꾸는 동안 이전 목록을 흐리게 남겨 둔다(화면이 비었다 채워지며 튀지 않게).
    placeholderData: keepPreviousData,
    staleTime: STALE_TIME_MS,
  })
}
