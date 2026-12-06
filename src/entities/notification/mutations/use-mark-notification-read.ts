import { useMutation, useQueryClient, type InfiniteData } from '@tanstack/react-query'

import type { UseMutationCallback } from '@/shared/api'

import { markNotificationRead, type NotificationPage } from '../api/notification-api'
import { NOTIFICATION_QUERY_KEYS } from '../queries/query-keys'

/**
 * 알림 하나를 읽음으로 바꾼다. 누르자마자 행 바탕이 바뀌게 목록 캐시(모든 분류)를 먼저 고치고,
 * 끝나면(성공·실패 모두) 목록·안 읽은 수를 다시 받는다. 실패(400 `NOTIFICATION_NOT_FOUND` 등)는 화면에 알리지 않는다:
 * 다시 받은 목록이 서버 상태로 되돌린다.
 */
export function useMarkNotificationRead(callbacks?: UseMutationCallback) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => markNotificationRead(id),
    onMutate: async (id) => {
      // 진행 중인 목록 요청이 늦게 도착해 방금 바꾼 값을 덮지 않게 먼저 멈춘다(끝나면 onSettled가 다시 받는다).
      await queryClient.cancelQueries({ queryKey: NOTIFICATION_QUERY_KEYS.list })
      queryClient.setQueriesData<InfiniteData<NotificationPage, string | null>>(
        { queryKey: NOTIFICATION_QUERY_KEYS.list },
        (data) =>
          data && {
            ...data,
            pages: data.pages.map((page) => ({
              ...page,
              items: page.items.map((item) => (item.id === id ? { ...item, read: true } : item)),
            })),
          },
      )
      callbacks?.onMutate?.()
    },
    onSuccess: () => callbacks?.onSuccess?.(),
    onError: (error) => callbacks?.onError?.(error),
    onSettled: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: NOTIFICATION_QUERY_KEYS.list }),
        queryClient.invalidateQueries({ queryKey: NOTIFICATION_QUERY_KEYS.unreadCount }),
      ])
      callbacks?.onSettled?.()
    },
  })
}
