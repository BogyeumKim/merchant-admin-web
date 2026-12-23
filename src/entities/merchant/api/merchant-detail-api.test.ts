// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { adoptToken } from '@/shared/auth'

import { fetchMerchant } from './merchant-detail-api'

const own = {
  merchantId: 'testmid001',
  merchantName: '테스트 가맹점 1호점',
  status: 'active',
  features: { smsRequest: 'available' },
  paymentRequestAllowed: true,
  prepayAllowed: false,
}
const profile = { merchantId: 'testmid001', status: 'active', businessType: '소매업', maxInstallmentMonths: 0 }

const fetchSpy = vi.fn((path: string) =>
  Promise.resolve(new Response(JSON.stringify(path === '/api/merchants/me/features' ? own : profile))),
)

beforeEach(() => {
  vi.stubGlobal('ReactNativeWebView', { postMessage: vi.fn() })
  vi.stubGlobal('fetch', fetchSpy)
  adoptToken({ token: 'x.e30.x', gen: 1, appVersion: null, appPlatform: null })
})
afterEach(() => {
  fetchSpy.mockClear()
  vi.unstubAllGlobals()
})

it('상세와 결제 서비스 상태를 합치고, 서버가 뺀 값은 없는 채로 둔다', async () => {
  const merchant = await fetchMerchant('testmid001')
  expect(merchant).toMatchObject({ businessType: '소매업', maxInstallmentMonths: 0 })
  expect(merchant.features.smsRequest).toBe('available')
  expect(merchant.terminalNo).toBeUndefined()
})

it('주소의 MID 모양이 틀리면 요청하지 않는다', async () => {
  await expect(fetchMerchant('../x')).rejects.toMatchObject({ code: 'MERCHANT_NOT_FOUND' })
  expect(fetchSpy).not.toHaveBeenCalled()
})
