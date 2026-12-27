// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { fetchSalesReport } from '../api/sales-report-api'
import { reportPeriod } from '../model/report-period'

import { useSalesReportData } from './use-sales-report-data'

vi.mock('../api/sales-report-api', () => ({ fetchSalesReport: vi.fn(() => Promise.resolve({})) }))

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-12-31T23:50:00+09:00'))
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const resumeApp = () =>
  act(async () => {
    window.dispatchEvent(new Event('visibilitychange'))
    await vi.advanceTimersByTimeAsync(100)
  })
const requestedMonths = () => vi.mocked(fetchSalesReport).mock.calls.map(([params]) => params.from)

it('앱으로 돌아오면 1분 안에는 다시 받지 않고, 달이 바뀐 뒤에는 새 달을 받는다', async () => {
  const client = new QueryClient({ defaultOptions: { queries: { refetchOnWindowFocus: false } } })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  // 화면처럼 그릴 때마다 오늘로 기간을 정하고, 받는 중 표시(`isFetching`)를 읽는다.
  renderHook(
    () => useSalesReportData({ unit: 'month', from: reportPeriod('month', 0).from, scope: undefined }).isFetching,
    { wrapper },
  )
  await act(() => vi.advanceTimersByTimeAsync(100))
  await resumeApp()
  expect(requestedMonths()).toEqual(['2026-12-01'])

  vi.setSystemTime(new Date('2027-01-01T00:10:00+09:00'))
  await resumeApp()
  expect(requestedMonths().at(-1)).toBe('2027-01-01')
  client.clear()
})
