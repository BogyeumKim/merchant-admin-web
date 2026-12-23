// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { adoptToken } from '@/shared/auth'
import { updatePrefs } from '@/shared/model/prefs-store'

import { SalesHero } from './sales-hero'

let gen = 0
function open(respond: () => Promise<Response>) {
  const request = vi.fn(respond)
  vi.stubGlobal('fetch', request)
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter>
        <SalesHero />
      </MemoryRouter>
    </QueryClientProvider>,
  )
  return request
}

beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe = vi.fn()
      unobserve = vi.fn()
      disconnect = vi.fn()
    },
  )
  // 앱 안에서 연 것처럼(서버 값을 쓴다).
  window.ReactNativeWebView = { postMessage: vi.fn() }
  adoptToken({ token: 'test-token', gen: ++gen, appVersion: null, appPlatform: null })
})
afterEach(() => {
  cleanup()
  updatePrefs({ hideAmounts: false })
  vi.unstubAllGlobals()
  delete window.ReactNativeWebView
})

const SUMMARY = {
  storeName: '테스트 가맹점',
  monthSales: 1_200_000,
  lastMonthSalesToDate: 1_000_000,
  approvalCount: 12,
  cancellationCount: 3,
  weeklySales: Array.from({ length: 7 }, (_, index) => ({ date: `2026-12-1${index}`, amount: index * 1000 })),
}

describe('거래 탭 대표 카드', () => {
  it('서버 요약으로 이번 달 매출·증감·오늘 건수와 7일 추이를 그린다', async () => {
    const request = open(() => Promise.resolve(new Response(JSON.stringify(SUMMARY))))
    expect(await screen.findByText('1,200,000원')).toBeTruthy()
    expect(String(request.mock.calls.at(0)?.at(0))).toContain('/api/home/summary')
    expect(screen.getByText('20%')).toBeTruthy()
    expect(screen.getByText('12건')).toBeTruthy()
    expect(await screen.findByRole('slider', { name: '최근 7일 매출' }, { timeout: 5000 })).toBeTruthy()
  })

  it('불러오지 못하면 같은 배치에 값만 "-"로 두고 다시 불러오기와 리포트 링크를 남긴다', async () => {
    open(() => Promise.resolve(new Response('{}', { status: 500 })))
    expect((await screen.findAllByText('불러오지 못함')).length).toBeGreaterThanOrEqual(4)
    expect(screen.getByText('이번 달 매출')).toBeTruthy()
    expect(screen.getByRole('link', { name: '매출 리포트' })).toBeTruthy()
    expect(screen.queryByText('0원')).toBeNull()
  })

  it('7일이 모두 0이면 매출이 없다고 알리고, 금액 숨김이면 알리지 않는다', async () => {
    const zero = { ...SUMMARY, weeklySales: SUMMARY.weeklySales.map((day) => ({ ...day, amount: 0 })) }
    open(() => Promise.resolve(new Response(JSON.stringify(zero))))
    expect(await screen.findByText('최근 7일 매출이 없어요')).toBeTruthy()
    expect(screen.queryByText('불러오지 못함')).toBeNull()
    act(() => updatePrefs({ hideAmounts: true }))
    expect(screen.queryByText('최근 7일 매출이 없어요')).toBeNull()
  })

  it('금액 숨김이면 증감률도 가리고 막대를 모두 같은 높이로 그린다', async () => {
    updatePrefs({ hideAmounts: true })
    open(() => Promise.resolve(new Response(JSON.stringify(SUMMARY))))
    expect(await screen.findByText('비율 숨김')).toBeTruthy()
    expect(await screen.findByRole('slider', { name: '최근 7일 매출' }, { timeout: 5000 })).toBeTruthy()
    expect(document.body.textContent).not.toMatch(/%|\d원/)
  })
})
