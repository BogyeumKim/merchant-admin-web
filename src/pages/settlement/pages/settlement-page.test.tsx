// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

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
