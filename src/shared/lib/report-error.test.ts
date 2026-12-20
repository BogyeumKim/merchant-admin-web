import { beforeEach, describe, expect, it, vi } from 'vitest'

const postToApp = vi.hoisted(() => vi.fn())
vi.mock('@/shared/bridge', () => ({ postToApp }))

const { isChunkLoadError, reportApiError, reportError } = await import('./report-error')

describe('reportError', () => {
  beforeEach(() => {
    postToApp.mockClear()
    vi.useFakeTimers()
    vi.advanceTimersByTime(60_000)
  })

  it('코드와 웹 버전만 보낸다', () => {
    reportError('CHUNK_LOAD_ERROR')
    expect(postToApp).toHaveBeenCalledWith('error.report', { code: 'CHUNK_LOAD_ERROR', webVersion: '0.0.0-test' })
  })

  it('같은 코드는 10초 안에 한 번만 보낸다', () => {
    reportError('RENDER_ERROR')
    reportError('RENDER_ERROR')
    expect(postToApp).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(10_000)
    reportError('RENDER_ERROR')
    expect(postToApp).toHaveBeenCalledTimes(2)
  })

  it('API 오류는 상태·코드별로 따로 세고 상태·코드를 싣는다', () => {
    reportApiError(500, 'UNKNOWN')
    reportApiError(503, 'TRANSACTION_SEARCH_UNAVAILABLE')
    reportApiError(500, 'UNKNOWN')
    expect(postToApp).toHaveBeenCalledTimes(2)
    expect(postToApp).toHaveBeenLastCalledWith('error.report', {
      code: 'API_ERROR',
      apiStatus: 503,
      apiCode: 'TRANSACTION_SEARCH_UNAVAILABLE',
      webVersion: '0.0.0-test',
    })
  })
})

describe('isChunkLoadError', () => {
  it.each([
    'Failed to fetch dynamically imported module: https://example.test/web/assets/a.js',
    'Importing a module script failed.',
    'error loading dynamically imported module: https://example.test/web/assets/a.js',
    'Unable to preload CSS for /web/assets/a.css',
  ])('화면 파일 실패: %s', (message) => {
    expect(isChunkLoadError(new TypeError(message))).toBe(true)
  })

  it('다른 오류는 아니다', () => {
    expect(isChunkLoadError(new Error('boom'))).toBe(false)
    expect(isChunkLoadError('Failed to fetch dynamically imported module')).toBe(false)
  })
})
