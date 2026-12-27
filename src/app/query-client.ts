import { QueryClient } from '@tanstack/react-query'

import { isApiError, isClientError, isNotReady, type ApiError } from '@/shared/api'

declare module '@tanstack/react-query' {
  interface Register {
    defaultError: ApiError
  }
}

/** 일시적 오류(네트워크, 타임아웃, 5xx)만 최대 2번 다시 시도한다. 4xx(401·403 포함)와 점검은 다시 보내지 않는다. */
const MAX_RETRIES = 2

function shouldRetry(failureCount: number, error: unknown): boolean {
  if (failureCount >= MAX_RETRIES) return false
  if (!isApiError(error)) return false
  if (isClientError(error) && error.code !== 'TOO_MANY_REQUESTS') return false
  if (isNotReady(error)) return false
  if (error.code === 'MAINTENANCE' || error.code === 'INVALID_RESPONSE') return false
  return true
}

/**
 * 캐시는 메모리에만 둔다(persist 플러그인 없음: 결제·정산 데이터가 디스크에 남지 않게).
 * `staleTime`은 쿼리마다 정한다. 기본값 30초는 정하지 않은 쿼리의 안전망이다.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: shouldRetry,
      // WebView 포커스 이벤트는 탭 전환과 맞지 않는다. 새로고침은 화면이 명시적으로 한다(계정 범위·매출 리포트만 쿼리에서 켠다).
      refetchOnWindowFocus: false,
      // 끊긴 동안 멈춰 두지 않고(기본 'online') 바로 실패로 알린다: 멈추면 "불러오는 중"이 끝나지 않는다. 다시 연결되면 새로 받는다.
      networkMode: 'always',
      refetchOnReconnect: true,
    },
    mutations: {
      retry: false,
      // 기본값('online')은 끊긴 동안 누른 요청을 들고 있다가 다시 연결되면 보낸다: 결제 요청이 뒤늦게 고객에게 나가면 안 된다.
      networkMode: 'always',
    },
  },
})
