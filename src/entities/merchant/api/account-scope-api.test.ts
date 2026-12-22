import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { adoptToken } from '@/shared/auth'

import { accessStatus } from '../model/scope'

import { fetchAccountScope } from './account-scope-api'

const SUMMARY = '/api/merchants/features/summary'
const ME = '/api/merchants/me/features'

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })

/** 요청 경로별 응답을 정하고, 실제 앱 안처럼(가짜 WebView) 부른다. */
function serve(responses: Record<string, () => Response>) {
  const fetchSpy = vi.fn((path: string) => Promise.resolve(responses[path]?.() ?? json({}, 500)))
  vi.stubGlobal('fetch', fetchSpy)
  return fetchSpy
}

const summary = (extra: object) => json({ totalCount: 0, activeCount: 0, features: emptyCounts, ...extra })
const emptyCounts = { smsRequest: {}, kakaoRequest: {}, keyinRequest: {}, cashReceipt: {}, cancelRequest: {} }

let gen = 0
const signInAs = (userType: number) => {
  const payload = btoa(JSON.stringify({ userType }))
  adoptToken({ token: `x.${payload}.x`, gen: ++gen, appVersion: null, appPlatform: null })
}

beforeEach(() => {
  vi.stubGlobal('window', { ReactNativeWebView: { postMessage: vi.fn() } })
})
afterEach(() => {
  vi.unstubAllGlobals()
})

describe('fetchAccountScope: 결제 요청 권한은 서버 값', () => {
  it.each([true, false])('그룹 계정은 summary의 paymentRequestAllowed(%s)를 그대로 쓴다', async (allowed) => {
    signInAs(2)
    serve({ [SUMMARY]: () => summary({ paymentRequestAllowed: allowed }) })
    expect((await fetchAccountScope()).paymentRequestAllowed).toBe(allowed)
  })

  it('값이 빠지면 보낼 수 없는 쪽으로 본다', async () => {
    signInAs(2)
    serve({ [SUMMARY]: () => summary({}) })
    expect((await fetchAccountScope()).paymentRequestAllowed).toBe(false)
  })

  it.each([true, false])('MID 계정도 me/features가 보낸 값(%s)을 그대로 쓴다', async (allowed) => {
    signInAs(1)
    const body = { merchantId: 'TESTMID0001', status: 'active', features: {} }
    const fetchSpy = serve({ [ME]: () => json({ ...body, paymentRequestAllowed: allowed, prepayAllowed: allowed }) })
    expect(await fetchAccountScope()).toMatchObject({ paymentRequestAllowed: allowed, prepayAllowed: allowed })
    expect(fetchSpy).toHaveBeenCalledTimes(1)
  })

  it.each([
    [{ paymentRequestAllowed: false, prepayAllowed: true }, true],
    [{ paymentRequestAllowed: true, prepayAllowed: false }, false],
    // 빠지면 쓸 수 없는 쪽으로 본다(결제 요청 권한으로 대신하지 않는다).
    [{ paymentRequestAllowed: true }, false],
  ])('선지급 권한: %o → %s', async (body, expected) => {
    signInAs(2)
    serve({ [SUMMARY]: () => summary(body) })
    expect((await fetchAccountScope()).prepayAllowed).toBe(expected)
  })

  it('서버가 실패하면 더미 값으로 넘어가지 않고 실패한다', async () => {
    signInAs(2)
    serve({})
    await expect(fetchAccountScope()).rejects.toMatchObject({ status: 500 })
  })
})

describe('accessStatus', () => {
  it('계정 권한이 없으면 막히고, 권한과 무관한 화면은 기능 상태를 따른다', async () => {
    signInAs(2)
    serve({ [SUMMARY]: () => summary({ paymentRequestAllowed: false }) })
    const scope = await fetchAccountScope()
    expect(accessStatus(scope, 'smsRequest', 'paymentRequestAllowed')).toBe('accountNotAllowed')
    expect(accessStatus(scope, 'smsRequest')).toBe(scope.features.smsRequest)
  })
})
