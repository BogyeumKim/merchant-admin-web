// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'

import { adoptToken } from '@/shared/auth'

import { fetchPaymentRequest, fetchPaymentRequests } from './payment-request-api'

afterEach(() => {
  vi.unstubAllGlobals()
})

it('전달 결과·고객 정보가 빠진 발송도 받고, 모양이 틀린 id는 요청하지 않는다', async () => {
  const item = {
    id: '1',
    channel: 'sms',
    merchantId: 'testmid001',
    linkStatus: 'sent',
    productName: '테스트 상품',
    amount: 1000,
    sentAt: '2026-12-23T10:00:00+09:00',
  }
  const fetchSpy = vi.fn<(path: string) => Promise<Response>>(() =>
    Promise.resolve(new Response(JSON.stringify({ items: [item] }))),
  )
  vi.stubGlobal('fetch', fetchSpy)
  vi.stubGlobal('ReactNativeWebView', { postMessage: vi.fn() })
  adoptToken({ token: 'x.e30.x', gen: 1, appVersion: null, appPlatform: null })

  const filters = { channel: 'sms', from: '2026-12-01', to: '2026-12-23', statuses: ['sent', 'paid'] } as const
  expect(await fetchPaymentRequests(filters, { cursor: null })).toEqual({ items: [item], nextCursor: null })
  expect(fetchSpy.mock.calls[0]?.[0]).toBe(
    '/api/payment-requests?channel=sms&from=2026-12-01&to=2026-12-23&status=sent%2Cpaid',
  )
  await expect(fetchPaymentRequest('../1')).rejects.toMatchObject({ code: 'PAYMENT_REQUEST_NOT_FOUND' })
  expect(fetchSpy).toHaveBeenCalledTimes(1)
})
