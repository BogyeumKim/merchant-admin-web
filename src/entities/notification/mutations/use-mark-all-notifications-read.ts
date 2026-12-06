import { useMutation, useQueryClient } from '@tanstack/react-query'

import type { UseMutationCallback } from '@/shared/api'

import { markAllNotificationsRead, type MarkAllReadInput } from '../api/notification-api'
import { NOTIFICATION_QUERY_KEYS } from '../queries/query-keys'

/** 고른 분류의 알림을 `upToId`까지 모두 읽음으로. 성공하면 목록(모든 분류)·안 읽은 수를 다시 받는다. */
export function useMarkAllNotificationsRead(callbacks?: UseMutationCallback<{ updatedCount: number }>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: MarkAllReadInput) => markAllNotificationsRead(input),
    onMutate: () => callbacks?.onMutate?.(),
    onSuccess: async (data) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: NOTIFICATION_QUERY_KEYS.list }),
        queryClient.invalidateQueries({ queryKey: NOTIFICATION_QUERY_KEYS.unreadCount }),
      ])
      callbacks?.onSuccess?.(data)
    },
    onError: (error) => callbacks?.onError?.(error),
    onSettled: () => callbacks?.onSettled?.(),
  })
}
