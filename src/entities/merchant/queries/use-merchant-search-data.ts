import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query'

import { fetchMerchants, type MerchantListFilters } from '../api/merchant-list-api'

import { MERCHANT_QUERY_KEYS } from './query-keys'

/** 가맹점 구성은 자주 바뀌지 않는다. 같은 검색어로 돌아오면 다시 받지 않는다. */
const STALE_TIME_MS = 60_000

/**
 * 가맹점 검색(커서 50개씩 무한 스크롤). 검색어가 쿼리 키에 들어가므로 검색어가 바뀌면 진행 중이던 이전 요청은 `signal`로
 * 취소되고, `keepPreviousData`로 새 결과가 올 때까지 이전 목록을 남겨 입력 중 깜빡임을 막는다.
 * 같은 필터를 쓰는 화면끼리 캐시를 나눈다(예: 결제 요청 화면의 "쓸 수 있는 가맹점 수" 확인과 고르기 목록 첫 페이지).
 */
export function useMerchantSearchData(filters: MerchantListFilters, { enabled = true }: { enabled?: boolean } = {}) {
  return useInfiniteQuery({
    queryKey: [...MERCHANT_QUERY_KEYS.list, filters],
    queryFn: ({ pageParam, signal }) => fetchMerchants(filters, { cursor: pageParam }, signal),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
    placeholderData: keepPreviousData,
    staleTime: STALE_TIME_MS,
    enabled,
  })
}
