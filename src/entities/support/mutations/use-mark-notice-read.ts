import { useCallback } from 'react'
import { useQueryClient, type InfiniteData } from '@tanstack/react-query'

import type { CursorPage } from '@/shared/api'

import type { NoticeSummary } from '../api/notice-api'
import { SUPPORT_QUERY_KEYS } from '../queries/query-keys'

/**
 * 공지를 읽음으로 표시한다. 읽음 API가 정해지지 않아 **목록 캐시만** 고친다(메모리 수준, 새로고침·재조회하면 서버 값으로 돌아감).
 * 캐시에 두므로 로그아웃(`auth.cleared` → QueryClient clear) 때 함께 사라진다.
 * 서버가 생기면 상세 조회 때 서버가 읽음 처리하고 여기서는 목록을 invalidate만 한다(docs/pending-decisions.md "공지 읽음 상태").
 */
export function useMarkNoticeRead() {
  const queryClient = useQueryClient()
  return useCallback(
    (id: string) => {
      queryClient.setQueryData<InfiniteData<CursorPage<NoticeSummary>, string | null>>(
        SUPPORT_QUERY_KEYS.noticeList,
        (data) => {
          if (!data?.pages.some((page) => page.items.some((item) => item.id === id && !item.read))) return data
          return {
            ...data,
            pages: data.pages.map((page) => ({
              ...page,
              items: page.items.map((item) => (item.id === id ? { ...item, read: true } : item)),
            })),
          }
        },
      )
    },
    [queryClient],
  )
}
