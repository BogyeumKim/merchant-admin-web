import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query'

import {
  fetchPrepaymentDetail,
  fetchPrepayments,
  fetchPrepaymentSummary,
  type PrepaymentFilters,
} from '../api/prepayment-api'

import { SETTLEMENT_QUERY_KEYS } from './query-keys'

/** 선지급 상태는 신청·지급·차감 때만 바뀐다. 앱 홈에서 신청하고 돌아오면 새로 받도록 길게 두지 않는다. */
const STALE_TIME_MS = 30_000

export function usePrepaymentSummaryData() {
  return useQuery({
    queryKey: SETTLEMENT_QUERY_KEYS.prepaymentSummary,
    queryFn: ({ signal }) => fetchPrepaymentSummary({ signal }),
    staleTime: STALE_TIME_MS,
  })
}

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

export function usePrepaymentDetailData(id: string) {
  return useQuery({
    queryKey: [...SETTLEMENT_QUERY_KEYS.prepaymentDetail, id],
    queryFn: ({ signal }) => fetchPrepaymentDetail(id, { signal }),
    staleTime: STALE_TIME_MS,
  })
}
