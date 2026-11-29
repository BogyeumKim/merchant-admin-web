import { useQuery } from '@tanstack/react-query'

import { fetchNotice } from '../api/notice-api'

import { SUPPORT_QUERY_KEYS } from './query-keys'

/** 올린 공지는 거의 고치지 않는다. */
const STALE_TIME_MS = 10 * 60_000

export function useNoticeDetailData(id: string) {
  return useQuery({
    queryKey: SUPPORT_QUERY_KEYS.noticeDetail(id),
    queryFn: ({ signal }) => fetchNotice(id, signal),
    staleTime: STALE_TIME_MS,
  })
}
