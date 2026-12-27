// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { adoptToken } from '@/shared/auth'

import { DepositReportPage } from './deposit-report-page'
import { SettlementPage } from './settlement-page'

beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe = vi.fn()
      unobserve = vi.fn()
      disconnect = vi.fn()
    },
  )
  vi.useFakeTimers({ toFake: ['Date'] })
})
afterEach(() => {
  cleanup()
  delete window.ReactNativeWebView
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

it('이번 달에 남은 입금 예정이 없으면(말일) 다음 달 첫 예정을 대표 카드에 보인다', async () => {
  // 한국 2027-01-31(일) 정오. 오늘 뒤의 예정은 다음 달 초에만 있다.
  vi.setSystemTime(new Date('2027-01-31T12:00:00+09:00'))
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter>
        <SettlementPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
  expect(await screen.findByText(/^2월 \d+일 \(.\)$/, {}, { timeout: 5000 })).toBeTruthy()
  expect(screen.queryByText('예정된 입금이 없어요')).toBeNull()
})

it.each([
  ['어제 거래까지 정산됐으면 금액을 보인다', '2026-12-26', false],
  ['그보다 이전이면 금액이 있어도 준비 중이다', '2026-12-25', true],
])('%s', async (_, salesThrough, preparing) => {
  vi.setSystemTime(new Date('2026-12-27T09:00:00+09:00'))
  window.ReactNativeWebView = { postMessage: vi.fn() }
  adoptToken({ token: `x.${btoa(JSON.stringify({ userType: 1 }))}.x`, gen: 1, appVersion: null, appPlatform: null })
  const day = (date: string, amount: number) => ({ date, status: 'scheduled', amount, count: 1 })
  const body = {
    month: '2026-12',
    totals: { settled: 700, scheduled: 3000 },
    days: [
      { date: '2026-12-24', status: 'settled', amount: 700, count: 1 },
      day('2026-12-28', 1000),
      day('2026-12-29', 2000),
    ],
    salesThrough,
  }
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.resolve(new Response(JSON.stringify(body)))),
  )
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter>
        <SettlementPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
  expect(await screen.findByText(/거래까지 반영했어요$/)).toBeTruthy()
  expect(screen.queryByText('정산 준비 중이에요') !== null).toBe(preparing)
  expect(screen.queryByText('다가오는 입금') === null).toBe(preparing)
  // 오늘부터의 달력 칸과 예정 합계는 바뀔 값이라 "-", 지난 날과 완료 합계는 그대로.
  expect(screen.queryByText('3,000원') === null).toBe(preparing)
  expect(screen.getByText('700원')).toBeTruthy()
  const cell = (name: RegExp) => screen.getByRole('button', { name })
  expect(cell(/^12월 29일/).textContent).toBe(preparing ? '화29-' : '화292천')
  expect(cell(/^12월 24일/).getAttribute('aria-label')).not.toContain('준비 중')
  expect(screen.queryAllByRole('button', { name: /준비 중$/ })).toHaveLength(preparing ? 5 : 0)
  cleanup()
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter>
        <DepositReportPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
  // 입금 리포트의 같은 카드도 같은 값이다.
  expect(await screen.findByText('700원')).toBeTruthy()
  expect(screen.queryByText('3,000원') === null).toBe(preparing)
})
