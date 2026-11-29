import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query'

import { fetchCancelRequests, type CancelRequestFilters } from '../api/cancel-request-api'

import { TRANSACTION_QUERY_KEYS } from './query-keys'

/** 처리 상태가 바뀌었는지 보러 들어오는 화면이라 짧게 둔다. */
const STALE_TIME_MS = 15_000

export function useCancelRequestsData(filters: CancelRequestFilters) {
  return useInfiniteQuery({
    queryKey: [...TRANSACTION_QUERY_KEYS.cancelRequestList, filters],
    queryFn: ({ pageParam, signal }) => fetchCancelRequests(filters, { cursor: pageParam }, signal),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
    placeholderData: keepPreviousData,
    staleTime: STALE_TIME_MS,
  })
}
