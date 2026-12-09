import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query'

import { fetchPreviewMerchants, type PreviewMerchantFilters } from '../api/preview-merchant-api'

export const PREVIEW_QUERY_KEYS = {
  merchants: ['preview', 'merchants'] as const,
}

const STALE_TIME_MS = 60_000

/**
 * 가맹점 검색(무한 스크롤). 검색어가 쿼리 키에 들어가므로 검색어가 바뀌면 이전 요청은 `signal`로 취소되고,
 * `keepPreviousData`로 새 결과가 올 때까지 이전 목록을 남겨 입력 중 깜빡임을 막는다.
 */
export function usePreviewMerchantsData(filters: PreviewMerchantFilters) {
  return useInfiniteQuery({
    queryKey: [...PREVIEW_QUERY_KEYS.merchants, filters],
    queryFn: ({ pageParam, signal }) => fetchPreviewMerchants(filters, { cursor: pageParam }, signal),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
    placeholderData: keepPreviousData,
    staleTime: STALE_TIME_MS,
  })
}
