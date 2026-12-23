// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { adoptToken } from '@/shared/auth'

import { fetchSettlementDetail, fetchSettlements } from './settlement-api'
import { fetchSettlementHolds } from './settlement-hold-api'

let gen = 0
const respond = (body: unknown) => {
  const fetchSpy = vi.fn<(path: string) => Promise<Response>>(() => Promise.resolve(new Response(JSON.stringify(body))))
  vi.stubGlobal('fetch', fetchSpy)
  return fetchSpy
}

beforeEach(() => {
  vi.stubGlobal('ReactNativeWebView', { postMessage: vi.fn() })
  adoptToken({ token: 'x.e30.x', gen: ++gen, appVersion: null, appPlatform: null })
})
afterEach(() => {
  vi.unstubAllGlobals()
})

const item = {
  id: 'testmid001-20261224',
  merchantId: 'testmid001',
  depositDate: '2026-12-24',
  salesFrom: '2026-12-23',
  salesTo: '2026-12-23',
  amount: -1200,
  status: 'scheduled',
}

it('조건을 거래 목록과 같은 이름으로 보내고, 마지막 쪽(nextCursor 없음)이면 더 부르지 않게 한다', async () => {
  const fetchSpy = respond({ items: [item] })
  const scope = { level: 'mid', id: 'testmid001' } as const
  const page = await fetchSettlements(
    { from: '2026-12-01', to: '2026-12-31', scope, statuses: ['scheduled'], sort: 'latest' },
    { cursor: null },
  )
  expect(page).toEqual({ items: [item], nextCursor: null })
  expect(fetchSpy.mock.calls[0]?.[0]).toBe(
    '/api/settlements?from=2026-12-01&to=2026-12-31&scopeLevel=mid&scopeId=testmid001&status=scheduled',
  )
})

it('취소만 있던 날(음수 입금액·수수료)과 선지급이 없는 상세도 받는다', async () => {
  respond({ ...item, grossSales: 0, cancelAmount: 1300, fee: -91, feeVat: -9, transactionCount: 1 })
  expect(await fetchSettlementDetail(item.id)).toMatchObject({
    amount: -1200,
    fee: -91,
    prepaidAmount: 0,
    byMethod: [],
  })
})

it('보류는 기간 없이 부르고, 모르는 사유가 와도 목록이 실패하지 않는다', async () => {
  const hold = {
    id: '1',
    merchantId: 'testmid001',
    reason: 'brandNew',
    amount: 100,
    status: 'held',
    setDate: '2025-01-02',
  }
  const fetchSpy = respond({ items: [hold] })
  expect((await fetchSettlementHolds({ status: 'held' }, { cursor: null })).items[0]?.reason).toBe('general')
  expect(fetchSpy.mock.calls[0]?.[0]).toBe('/api/settlements/holds?status=held')
})
