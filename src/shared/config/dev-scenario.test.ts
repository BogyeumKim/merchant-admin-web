// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'

// 고른 시나리오는 모듈 변수라 테스트마다 새로 불러온다.
async function loadDevScenario() {
  vi.resetModules()
  return import('./dev-scenario')
}

afterEach(() => {
  window.history.replaceState(null, '', '/')
  vi.restoreAllMocks()
})

describe('adoptDevScenarioFromUrl (개발 서버)', () => {
  it('devScenario만 주소에서 지우고 다른 쿼리·hash는 그대로 둔다', async () => {
    vi.spyOn(console, 'debug').mockImplementation(() => undefined)
    window.history.replaceState(null, '', '/web/transactions?theme=dark&devScenario=dealer&q=%20a+b#top')
    const { adoptDevScenarioFromUrl, getDevScenario } = await loadDevScenario()
    adoptDevScenarioFromUrl()

    expect(getDevScenario()).toBe('dealer')
    expect(`${window.location.pathname}${window.location.search}${window.location.hash}`).toBe(
      '/web/transactions?theme=dark&q=%20a+b#top',
    )
  })

  it('모르는 값이면 기본값을 두고 키는 지운다', async () => {
    vi.spyOn(console, 'debug').mockImplementation(() => undefined)
    window.history.replaceState(null, '', '/web/menu?devScenario=nope')
    const { adoptDevScenarioFromUrl, getDevScenario, DEFAULT_DEV_SCENARIO } = await loadDevScenario()
    adoptDevScenarioFromUrl()

    expect(getDevScenario()).toBe(DEFAULT_DEV_SCENARIO)
    expect(window.location.search).toBe('')
  })
})
