// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { adoptToken } from '@/shared/auth'

import { SettlementHistoryPage } from './settlement-history-page'

const item = (id: string, depositDate: string, status: string, amount: number) => ({
  ...{ id, depositDate, status, amount, merchantId: 'M1', salesFrom: '2026-12-23', salesTo: '2026-12-23' },
  ...{ grossSales: amount + 11, cancelAmount: 0, fee: 10, feeVat: 1 },
})

function open(salesThrough: string, path = '/settlement/history') {
  const answers: Record<string, unknown> = {
    '/api/settlements/calendar': {
      month: '2026-12',
      totals: { settled: 700, scheduled: 3000 },
      days: [
        { date: '2026-12-24', status: 'settled', amount: 700, count: 1 },
        { date: '2026-12-28', status: 'scheduled', amount: 3000, count: 1 },
      ],
      salesThrough,
    },
    '/api/settlements/summary': { count: 2, amount: 3700 },
    '/api/settlements': {
      items: [item('S2', '2026-12-28', 'scheduled', 3000), item('S1', '2026-12-24', 'settled', 700)],
      nextCursor: null,
    },
  }
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string) =>
      Promise.resolve(new Response(JSON.stringify(answers[url.split('?')[0] ?? ''] ?? { count: 0, amount: 0 }))),
    ),
  )
  const router = createMemoryRouter(
    [
      { path: '/settlement', element: <p>정산 첫 화면</p> },
      { path: '/settlement/history', element: <SettlementHistoryPage /> },
      { path: '/settlement/history/:itemId', element: <p>상세</p> },
    ],
    { initialEntries: ['/settlement', path] },
  )
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return router
}

beforeEach(() => {
  const observer = class {
    observe = vi.fn()
    unobserve = vi.fn()
    disconnect = vi.fn()
  }
  vi.stubGlobal('ResizeObserver', observer)
  vi.stubGlobal('IntersectionObserver', observer)
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-27T09:00:00+09:00'))
  window.ReactNativeWebView = { postMessage: vi.fn() }
  adoptToken({ token: `x.${btoa(JSON.stringify({ userType: 1 }))}.x`, gen: 1, appVersion: null, appPlatform: null })
})
afterEach(() => {
  cleanup()
  delete window.ReactNativeWebView
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

it.each([
  ['월별: 어제 거래까지 정산됐으면 예정 금액을 보인다', '2026-12-26', '', false],
  ['월별: 준비 중이면 예정이 든 금액은 모두 "-"다', '2026-12-25', '', true],
  ['직접 설정 기간도 같다', '2026-12-25', '?period=custom&from=2026-12-01&to=2026-12-27', true],
])('%s', async (_, salesThrough, search, preparing) => {
  open(salesThrough, `/settlement/history${search}`)
  // 지난 정산 줄은 늘 그대로다.
  expect((await screen.findAllByText('700원')).length).toBeGreaterThan(0)
  expect(screen.queryAllByText('3,000원').length === 0).toBe(preparing)
  expect(screen.queryByText('3,700원') === null).toBe(preparing)
  expect(document.querySelector('a[href="/settlement/history/S1"]')).toBeTruthy()
  expect(document.querySelector('a[href="/settlement/history/S2"]') === null).toBe(preparing)
})

it('정산 완료 탭의 합계는 준비 중에도 보인다', async () => {
  open('2026-12-25', '/settlement/history?status=settled')
  expect(await screen.findByText('3,700원')).toBeTruthy()
})

it('펼친 달력은 상세에 갔다 돌아와도 펼쳐져 있고, 새로 들어오면 접혀 있다', async () => {
  const router = open('2026-12-26')
  await router.navigate('/settlement')
  await screen.findByText('정산 첫 화면')
  await router.navigate('/settlement/history')
  fireEvent.click(await screen.findByRole('button', { name: '달력 펼치기' }))
  await router.navigate('/settlement/history/S1')
  expect(await screen.findByText('상세')).toBeTruthy()
  await router.navigate(-1)
  expect(await screen.findByRole('button', { name: '달력 접기' })).toBeTruthy()
  await router.navigate('/settlement')
  await screen.findByText('정산 첫 화면')
  await router.navigate('/settlement/history')
  expect(await screen.findByRole('button', { name: '달력 펼치기' })).toBeTruthy()
})
