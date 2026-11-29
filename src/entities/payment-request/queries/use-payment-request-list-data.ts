import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query'

import { DEFAULT_PAGE_SIZE } from '@/shared/api'

import { fetchPaymentRequests, type PaymentRequestFilters } from '../api/payment-request-api'

import { PAYMENT_REQUEST_QUERY_KEYS } from './query-keys'

/** 링크 상태(결제완료·만료)가 수시로 바뀐다. 다시 들어오면 새로 받되 뒤로가기 정도는 캐시로 바로 그린다. */
const STALE_TIME_MS = 30_000

export function usePaymentRequestListData(filters: PaymentRequestFilters) {
  return useInfiniteQuery({
    queryKey: [...PAYMENT_REQUEST_QUERY_KEYS.list(filters.channel), filters],
    queryFn: ({ pageParam, signal }) =>
      fetchPaymentRequests(filters, { cursor: pageParam, size: DEFAULT_PAGE_SIZE }, signal),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
    // 필터를 바꾸는 동안 이전 목록을 흐리게 남겨 둔다(화면이 비었다가 다시 차지 않게).
    placeholderData: keepPreviousData,
    staleTime: STALE_TIME_MS,
  })
}
