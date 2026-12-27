// @vitest-environment jsdom
import { QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createBrowserRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { TransactionDetailPage } from '@/pages/transactions'
import { updatePrefs } from '@/shared/model/prefs-store'

import { receiveNavOpen } from '../nav-open'
import { queryClient } from '../query-client'
import { RootLayout } from './root-layout'

/** 앱이 매출 리포트를 여는 주소(`nav.open`)와 화면의 처음 단위. 실제 틀·라우터·화면으로 확인한다(자료는 토큰이 없어 부르지 않는다). */
const WEEK = '/transactions/sales-report'
const MONTH = '/transactions/sales-report?period=month'

let router: ReturnType<typeof createBrowserRouter>

beforeEach(() => {
  vi.stubGlobal('scrollTo', vi.fn())
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe = vi.fn()
      unobserve = vi.fn()
      disconnect = vi.fn()
    },
  )
  updatePrefs({ locale: 'ko' })
  window.history.replaceState(null, '', '/transactions')
  router = createBrowserRouter([
    {
      element: <RootLayout />,
      children: [
        { path: 'transactions', element: <p>root</p> },
        { path: 'transactions/:menuId', element: <TransactionDetailPage /> },
      ],
    },
  ])
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
})
afterEach(() => {
  cleanup()
  router.dispose()
  queryClient.clear()
  vi.unstubAllGlobals()
})

const open = async (path: string) => {
  const before = router.state.location.key
  act(() => receiveNavOpen(path))
  await waitFor(() => {
    expect(router.state.location.key).not.toBe(before)
    expect(`${router.state.location.pathname}${router.state.location.search}`).toBe(path)
  })
}
const expectUnit = (name: '주간' | '월간') =>
  waitFor(() => expect(screen.getByRole('radio', { name }).getAttribute('aria-checked')).toBe('true'))
/** 이번 달을 보고 있으면 다음 달로 갈 수 없다. */
const nextMonthBlocked = () => screen.getByRole('button', { name: '다음 달' }).getAttribute('aria-disabled') === 'true'

it('쿼리가 없으면 이번 주, period=month면 이번 달부터 연다', async () => {
  await open(WEEK)
  await expectUnit('주간')
  await open(MONTH)
  await expectUnit('월간')
  await open(WEEK)
  await expectUnit('주간')
})

it('열린 화면에서 단위·기간을 바꿨어도 같은 주소로 다시 열면 이번 달로 돌아온다', async () => {
  await open(MONTH)
  await expectUnit('월간')
  fireEvent.click(screen.getByRole('button', { name: '이전 달' }))
  expect(nextMonthBlocked()).toBe(false)
  await open(MONTH)
  await expectUnit('월간')
  expect(nextMonthBlocked()).toBe(true)

  fireEvent.click(screen.getByRole('radio', { name: '주간' }))
  await expectUnit('주간')
  await open(MONTH)
  await expectUnit('월간')
})
