import { useQuery } from '@tanstack/react-query'

import { fetchNotificationUnreadCount } from '../api/notification-api'

import { NOTIFICATION_QUERY_KEYS } from './query-keys'

const STALE_TIME_MS = 30_000

/**
 * 안 읽은 알림 수(계정 전체, 분류 구분 없음). 앱 종 배지는 앱이 같은 API로 직접 그린다.
 * 웹 화면에서는 아직 쓰는 곳이 없고, 읽음 처리 뒤 함께 무효화해 값이 어긋나지 않게만 한다.
 */
export function useNotificationUnreadCountData() {
  return useQuery({
    queryKey: NOTIFICATION_QUERY_KEYS.unreadCount,
    queryFn: ({ signal }) => fetchNotificationUnreadCount(signal),
    staleTime: STALE_TIME_MS,
  })
}
