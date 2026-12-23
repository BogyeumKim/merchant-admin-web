import { useInfiniteQuery } from '@tanstack/react-query'

import { fetchNotices } from '../api/notice-api'

import { SUPPORT_QUERY_KEYS } from './query-keys'

/** 새 공지가 보이도록 다른 안내 글보다 짧게 둔다. */
const STALE_TIME_MS = 60_000

export function useNoticesData() {
  return useInfiniteQuery({
    queryKey: SUPPORT_QUERY_KEYS.noticeList,
    queryFn: ({ pageParam, signal }) => fetchNotices({ cursor: pageParam }, signal),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
    staleTime: STALE_TIME_MS,
  })
}
