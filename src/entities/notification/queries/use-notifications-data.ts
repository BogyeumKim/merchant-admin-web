import { useInfiniteQuery } from '@tanstack/react-query'

import { fetchNotifications, type NotificationFilters } from '../api/notification-api'

import { NOTIFICATION_QUERY_KEYS } from './query-keys'

/** 알림은 새로 쌓이는 목록이라 짧게 둔다(다시 들어오면 바로 새 알림이 보이게). */
const STALE_TIME_MS = 30_000

export function useNotificationsData(filters: NotificationFilters) {
  return useInfiniteQuery({
    queryKey: [...NOTIFICATION_QUERY_KEYS.list, filters],
    queryFn: ({ pageParam, signal }) => fetchNotifications(filters, { cursor: pageParam }, signal),
    initialPageParam: null as string | null,
    // 마지막 페이지는 nextCursor가 빠지므로 hasNext로 끝을 본다.
    getNextPageParam: (last) => (last.hasNext ? (last.nextCursor ?? undefined) : undefined),
    staleTime: STALE_TIME_MS,
  })
}
