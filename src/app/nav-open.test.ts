// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'

import { historyIndex } from '@/shared/lib/history'

// 모듈 변수(이 WebView의 탭·보관한 요청·실행기)가 테스트 사이에 섞이지 않게 테스트마다 새로 불러온다.
async function loadNavOpen() {
  vi.resetModules()
  return import('./nav-open')
}

const pathOf = () => `${window.location.pathname}${window.location.search}`

afterEach(() => {
  window.history.replaceState(null, '', '/')
})

describe('adoptInitialPathFromUrl: 첫 주소', () => {
  it('허용된 상세 주소면 탭 루트를 맨 아래에 넣어 뒤로가기가 탭 루트로 간다', async () => {
    window.history.replaceState(null, '', '/transactions/history/QATID00001397')
    const { adoptInitialPathFromUrl } = await loadNavOpen()
    adoptInitialPathFromUrl()

    expect(pathOf()).toBe('/transactions/history/QATID00001397')
    expect(window.history.state).toEqual({ usr: null, key: 'default', idx: 1 })
    expect(historyIndex()).toBe(1)
  })

  it('허용되지 않은 주소면 탭 루트로 바꾸고 히스토리를 쌓지 않는다', async () => {
    window.history.replaceState(null, '', '/transactions/unknown-menu?scope=all')
    const { adoptInitialPathFromUrl } = await loadNavOpen()
    adoptInitialPathFromUrl()

    expect(pathOf()).toBe('/transactions')
    expect(historyIndex()).toBe(0)
  })

  it('새로고침처럼 라우터 히스토리가 이미 있으면 탭 루트를 또 넣지 않는다', async () => {
    window.history.replaceState({ usr: null, key: 'k1', idx: 3 }, '', '/transactions/history?period=week&x=1')
    const { adoptInitialPathFromUrl } = await loadNavOpen()
    adoptInitialPathFromUrl()

    expect(pathOf()).toBe('/transactions/history?period=week')
    expect(historyIndex()).toBe(3)
  })
})

describe('receiveNavOpen: 앱의 nav.open', () => {
  it('허용된 경로는 다시 조립한 경로로 실행기에 넘긴다', async () => {
    window.history.replaceState(null, '', '/transactions')
    const { adoptInitialPathFromUrl, receiveNavOpen, registerNavOpenExecutor } = await loadNavOpen()
    adoptInitialPathFromUrl()
    const run = vi.fn()
    registerNavOpenExecutor(run)

    receiveNavOpen('/transactions/history?period=today&unknown=1')
    expect(run).toHaveBeenCalledWith('/transactions/history?period=today')
    receiveNavOpen('/transactions/sales-report?period=month')
    expect(run).toHaveBeenLastCalledWith('/transactions/sales-report?period=month')
    receiveNavOpen('/transactions/sales-report?period=year')
    expect(run).toHaveBeenLastCalledWith('/transactions/sales-report')
  })

  it.each(['/settlement/history', '/transactions/history/../../menu', '/transactions/settings', '//evil.example'])(
    '허용되지 않은 경로(%s)는 무시한다',
    async (raw) => {
      window.history.replaceState(null, '', '/transactions')
      const { adoptInitialPathFromUrl, receiveNavOpen, registerNavOpenExecutor } = await loadNavOpen()
      adoptInitialPathFromUrl()
      const run = vi.fn()
      registerNavOpenExecutor(run)

      receiveNavOpen(raw)
      expect(run).not.toHaveBeenCalled()
    },
  )

  it('라우터 준비 전 요청은 마지막 하나만 보관했다가 실행기가 걸리면 실행하고, 로그아웃하면 버린다', async () => {
    window.history.replaceState(null, '', '/transactions')
    const nav = await loadNavOpen()
    nav.adoptInitialPathFromUrl()

    nav.receiveNavOpen('/transactions/history')
    nav.receiveNavOpen('/transactions/history/TX1')
    const run = vi.fn()
    const unregister = nav.registerNavOpenExecutor(run)
    expect(run).toHaveBeenCalledTimes(1)
    expect(run).toHaveBeenCalledWith('/transactions/history/TX1')

    unregister()
    nav.receiveNavOpen('/transactions/history')
    nav.dropPendingNavOpen()
    const next = vi.fn()
    nav.registerNavOpenExecutor(next)
    expect(next).not.toHaveBeenCalled()
  })
})
