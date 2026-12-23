import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query'

import { fetchPrepayments, fetchPrepaymentSummary, type PrepaymentFilters } from '../api/prepayment-api'

import { SETTLEMENT_QUERY_KEYS } from './query-keys'

/** 선지급 상태는 신청·처리 때만 바뀐다. 앱 홈에서 신청하고 돌아오면 새로 받도록 길게 두지 않는다. */
const STALE_TIME_MS = 30_000

export function usePrepaymentsData(filters: PrepaymentFilters) {
  return useInfiniteQuery({
    queryKey: [...SETTLEMENT_QUERY_KEYS.prepaymentList, filters],
    queryFn: ({ pageParam, signal }) => fetchPrepayments(filters, { cursor: pageParam }, signal),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
    // 필터를 바꾸는 동안 이전 목록을 흐리게 남겨 둔다(화면이 비었다 채워지며 튀지 않게).
    placeholderData: keepPreviousData,
    staleTime: STALE_TIME_MS,
  })
}

/** 목록과 같은 조건의 건수·금액 합. 정렬은 합계와 무관해 키에서 뺀다. */
export function usePrepaymentSummaryData(filters: PrepaymentFilters) {
  const summaryFilters: PrepaymentFilters = { ...filters, sort: undefined }
  return useQuery({
    queryKey: [...SETTLEMENT_QUERY_KEYS.prepaymentList, 'summary', summaryFilters],
    queryFn: ({ signal }) => fetchPrepaymentSummary(summaryFilters, signal),
    placeholderData: keepPreviousData,
    staleTime: STALE_TIME_MS,
  })
}
