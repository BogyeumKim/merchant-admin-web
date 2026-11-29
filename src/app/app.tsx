import { QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from 'react-router'

import { useAuthStatus } from '@/shared/auth'
import { OpenInAppScreen } from '@/shared/ui/open-in-app-screen'

import { queryClient } from './query-client'
import { getRouter } from './router'

type AppProps = {
  /** 앱 안(또는 개발 mock)이면 true. 운영 빌드를 일반 브라우저로 열면 false. */
  bridgeAvailable: boolean
}

export function App({ bridgeAvailable }: AppProps) {
  if (!bridgeAvailable) return <OpenInAppScreen />
  return (
    <QueryClientProvider client={queryClient}>
      <AuthGate />
    </QueryClientProvider>
  )
}

/** 토큰이 있을 때만 화면을 그린다. 기다리는 중·세션 종료는 빈 화면(앱이 로그인·로그아웃 화면을 맡는다). */
function AuthGate() {
  const status = useAuthStatus()
  if (status !== 'ready') return null
  return <RouterProvider router={getRouter()} />
}
