// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { adoptToken } from '@/shared/auth'

import { MenuItemGate } from './feature-gate'
import { TabMenuList } from './tab-menu-list'

let gen = 0
/** 앱 안에서 그룹 계정으로 연 것처럼 두고, 기능 요약 API의 응답만 바꾼다. */
function open(respond: () => Promise<Response>) {
  vi.stubGlobal('fetch', vi.fn(respond))
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter>
        <TabMenuList tab="transactions" />
        <MenuItemGate tab="settlement" menuId="prepayments">
          <p>선지급 자료</p>
        </MenuItemGate>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}
const answer =
  (allowed: boolean, launched = true) =>
  () => {
    const features = { smsRequest: {}, kakaoRequest: {}, keyinRequest: {}, cashReceipt: {}, cancelRequest: {} }
    const launchFeatures = { smsRequest: launched, prepay: launched }
    const permissions = { paymentRequestAllowed: allowed, prepayAllowed: allowed }
    const body = { totalCount: 0, activeCount: 0, features, launchFeatures, ...permissions }
    return Promise.resolve(new Response(JSON.stringify(body)))
  }

const PREPAY_NOTICE = '선지급은 사업자·가맹점 계정에서 쓸 수 있어요'

beforeEach(() => {
  // jsdom에 없다(행이 자기 폭을 잴 때 쓴다).
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe = vi.fn()
      unobserve = vi.fn()
      disconnect = vi.fn()
    },
  )
  window.ReactNativeWebView = { postMessage: vi.fn() }
  adoptToken({ token: `x.${btoa(JSON.stringify({ userType: 2 }))}.x`, gen: ++gen, appVersion: null, appPlatform: null })
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  delete window.ReactNativeWebView
})

describe('계정 권한에 따른 메뉴와 화면', () => {
  it('쓸 수 있으면 메뉴와 자료를 그린다', async () => {
    open(answer(true))
    expect(await screen.findByText('선지급 자료')).toBeTruthy()
    expect(screen.getByRole('heading', { name: '결제 받기' })).toBeTruthy()
  })

  it('쓸 수 없으면 묶음까지 숨기고, 직접 연 화면은 자료 대신 안내한다', async () => {
    open(answer(false))
    expect(await screen.findByText(PREPAY_NOTICE)).toBeTruthy()
    expect(screen.getByRole('button', { name: '정산 내역 보기' })).toBeTruthy()
    expect(screen.queryByText('결제 받기')).toBeNull()
    expect(screen.queryByText('선지급 자료')).toBeNull()
  })

  it('아직 열지 않은 기능은 계정이 쓸 수 있어도 숨기고, 직접 연 화면은 준비 중이다', async () => {
    open(answer(true, false))
    expect(await screen.findByText('준비 중인 화면이에요.')).toBeTruthy()
    expect(screen.queryByText('결제 받기')).toBeNull()
    expect(screen.queryByText('선지급 자료')).toBeNull()
    expect(screen.queryByText('일부 메뉴를 불러오지 못했어요')).toBeNull()
  })

  it('불러오지 못하면 숨긴 메뉴가 있다고 알리고, 쓸 수 없는 계정으로 안내하지 않는다', async () => {
    open(() => Promise.resolve(new Response('{}', { status: 500 })))
    expect(await screen.findByText('일부 메뉴를 불러오지 못했어요')).toBeTruthy()
    expect(screen.queryByText('결제 받기')).toBeNull()
    expect(screen.queryByText(PREPAY_NOTICE)).toBeNull()
    expect(screen.queryByText('선지급 자료')).toBeNull()
  })
})
