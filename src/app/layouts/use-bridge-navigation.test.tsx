// @vitest-environment jsdom
import { act, cleanup, render, waitFor } from '@testing-library/react'
import { createBrowserRouter, Outlet, RouterProvider } from 'react-router'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'

import { onAppMessage, startBridge } from '@/shared/bridge'

import { receiveNavOpen } from '../nav-open'
import { useBridgeNavigation } from './use-bridge-navigation'

/**
 * 앱 ↔ 웹 화면 이동을 실제 브리지(앱 모드, message 이벤트) + 실제 브라우저 라우터로 확인한다.
 * 화면은 빈 자리표시로 두고 `useBridgeNavigation`만 건다(`RootLayout`과 같은 자리).
 */

/** 웹이 앱에 보낸 메시지(주입 객체 `postMessage`로 나간 문자열을 풀어 둔 것). */
const sentToApp: { type: string; id?: string; payload: unknown }[] = []

beforeAll(async () => {
  window.ReactNativeWebView = {
    postMessage: (raw) => sentToApp.push(JSON.parse(raw) as { type: string; id?: string; payload: unknown }),
  }
  // bootstrap과 같은 연결: nav.open은 검증(`receiveNavOpen`)을 거쳐 라우터 안 실행기로 간다.
  onAppMessage((message) => {
    if (message.type === 'nav.open') receiveNavOpen(message.payload.path)
  })
  await startBridge()
})

function Harness() {
  useBridgeNavigation()
  return <Outlet />
}

const routes = [
  {
    element: <Harness />,
    children: [
      { path: 'transactions', element: <p>root</p> },
      { path: 'transactions/:menuId', element: <p>menu</p> },
      { path: 'transactions/:menuId/:itemId', element: <p>item</p> },
    ],
  },
]

type Router = ReturnType<typeof createBrowserRouter>
/** 테스트마다 만든 라우터. 끝나면 popstate 구독을 풀어 다음 테스트의 라우터와 섞이지 않게 한다. */
const routers: Router[] = []

function renderAt(path: string): Router {
  window.history.replaceState(null, '', path)
  const router = createBrowserRouter(routes)
  routers.push(router)
  render(<RouterProvider router={router} />)
  return router
}

function sendFromApp(message: object) {
  act(() => {
    window.dispatchEvent(new MessageEvent('message', { data: JSON.stringify({ version: 1, ...message }), origin: '' }))
  })
}

const lastNavState = () => sentToApp.filter((message) => message.type === 'nav.state').at(-1)

afterEach(() => {
  cleanup()
  for (const router of routers.splice(0)) router.dispose()
  sentToApp.length = 0
})

describe('useBridgeNavigation', () => {
  it('경로가 바뀌면 nav.state로 경로와 뒤로 갈 수 있는지 알린다', async () => {
    const router = renderAt('/transactions')
    await waitFor(() => expect(lastNavState()?.payload).toEqual({ path: '/transactions', canGoBack: false }))

    await act(() => router.navigate('/transactions/history'))
    await waitFor(() => expect(lastNavState()?.payload).toEqual({ path: '/transactions/history', canGoBack: true }))
  })

  it('nav.open: 허용된 경로는 탭 루트 위에 연다', async () => {
    const router = renderAt('/transactions')
    sendFromApp({ type: 'nav.open', payload: { path: '/transactions/history/QATID00001397' } })

    await waitFor(() => expect(router.state.location.pathname).toBe('/transactions/history/QATID00001397'))
    await waitFor(() =>
      expect(lastNavState()?.payload).toEqual({ path: '/transactions/history/QATID00001397', canGoBack: true }),
    )
  })

  it('nav.open: 다른 탭·허용 목록 밖 경로는 무시한다', async () => {
    const router = renderAt('/transactions')
    sendFromApp({ type: 'nav.open', payload: { path: '/settlement/history' } })
    sendFromApp({ type: 'nav.open', payload: { path: '/transactions/no-such-menu' } })

    // 처리 차례(큐)를 한 번 넘긴 뒤에도 그대로인지 본다.
    await act(() => Promise.resolve())
    expect(router.state.location.pathname).toBe('/transactions')
  })

  it('nav.back: 웹 히스토리가 있으면 되감고, 없으면 같은 id로 canGoBack=false를 답한다', async () => {
    const router = renderAt('/transactions')
    await act(() => router.navigate('/transactions/history'))

    sendFromApp({ type: 'nav.back', id: 'back-1', payload: {} })
    await waitFor(() => expect(router.state.location.pathname).toBe('/transactions'))

    sendFromApp({ type: 'nav.back', id: 'back-2', payload: {} })
    expect(sentToApp.at(-1)).toMatchObject({
      type: 'nav.state',
      id: 'back-2',
      payload: { path: '/transactions', canGoBack: false },
    })
  })

  it('tab.reselect: 상세에서 누르면 탭 루트로 되감는다', async () => {
    const router = renderAt('/transactions')
    await act(() => router.navigate('/transactions/history'))
    await act(() => router.navigate('/transactions/history/TX1'))

    sendFromApp({ type: 'tab.reselect', payload: {} })
    await waitFor(() => expect(router.state.location.pathname).toBe('/transactions'))
  })
})
