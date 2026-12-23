import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query'

import { fetchSettlementHolds, fetchSettlementHoldSummary, type HoldFilters } from '../api/settlement-hold-api'

import { SETTLEMENT_QUERY_KEYS } from './query-keys'

/** 보류는 설정·해제 때만 바뀐다. 정산 목록과 같은 주기로 둔다. */
const STALE_TIME_MS = 60_000

export function useSettlementHoldsData(filters: HoldFilters) {
  return useInfiniteQuery({
    queryKey: [...SETTLEMENT_QUERY_KEYS.holds, 'list', filters],
    queryFn: ({ pageParam, signal }) => fetchSettlementHolds(filters, { cursor: pageParam }, signal),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
    placeholderData: keepPreviousData,
    staleTime: STALE_TIME_MS,
  })
}

/** 건수·금액 합. 정산 내역 위 안내도 쓴다: 범위를 바꾸는 동안 이전 값을 두어 안내가 사라졌다 나타나며 아래를 밀지 않게 한다. */
export function useSettlementHoldSummaryData(filters: HoldFilters) {
  return useQuery({
    queryKey: [...SETTLEMENT_QUERY_KEYS.holds, 'summary', filters],
    queryFn: ({ signal }) => fetchSettlementHoldSummary(filters, signal),
    placeholderData: keepPreviousData,
    staleTime: STALE_TIME_MS,
  })
}
