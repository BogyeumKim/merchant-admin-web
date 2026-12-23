// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { adoptToken } from '@/shared/auth'

import { fetchDepositTrend } from './deposit-trend-api'
import { fetchSettlementDetail, fetchSettlements, fetchVatReport } from './settlement-api'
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
  grossSales: 0,
  cancelAmount: 1300,
  fee: -91,
  feeVat: -9,
  prepaidAmount: 0,
  prepaidFee: 0,
}

it('조건을 거래 목록과 같은 이름으로 보내고, 마지막 쪽(nextCursor 없음)이면 더 부르지 않게 한다', async () => {
  const fetchSpy = respond({ items: [item] })
  const scope = { level: 'mid', id: 'testmid001' } as const
  const page = await fetchSettlements(
    { from: '2026-12-01', to: '2026-12-31', scope, statuses: ['scheduled'], sort: 'latest' },
    { cursor: null },
  )
  expect(page).toEqual({ items: [{ ...item, otherDeduction: 0 }], nextCursor: null })
  expect(fetchSpy.mock.calls[0]?.[0]).toBe(
    '/api/settlements?from=2026-12-01&to=2026-12-31&scopeLevel=mid&scopeId=testmid001&status=scheduled',
  )
})

it('취소만 있던 날(음수 입금액·수수료)과 선지급이 없는 상세도 받는다', async () => {
  respond({ ...item, transactionCount: 1 })
  expect(await fetchSettlementDetail(item.id)).toMatchObject({
    amount: -1200,
    fee: -91,
    prepaidAmount: 0,
    byMethod: [],
  })
})

it('보류는 기간 없이 부르고, 모르는 사유·금액 없는 전액 보류가 와도 목록이 실패하지 않는다', async () => {
  const hold = {
    id: '1',
    merchantId: 'testmid001',
    reason: 'brandNew',
    status: 'held',
    setDate: '2025-01-02',
  }
  const fetchSpy = respond({ items: [hold] })
  expect((await fetchSettlementHolds({ status: 'held' }, { cursor: null })).items[0]?.reason).toBe('general')
  expect(fetchSpy.mock.calls[0]?.[0]).toBe('/api/settlements/holds?status=held')
})

it('월별 입금의 합계·평균·증감을 계산하고, 그 전 달이 0원이면 비율을 두지 않는다', async () => {
  const months = [0, 100, 151].map((depositAmount, index) => ({
    month: `2026-0${index + 1}`,
    depositAmount,
    depositCount: 1,
  }))
  respond({ months })
  expect((await fetchDepositTrend({ months: 6 })).summary).toEqual({
    totalAmount: 251,
    averageAmount: 83,
    previousChangeAmount: 51,
    previousChangeRate: 0.51,
  })
  respond({ months: months.slice(0, 2) })
  expect((await fetchDepositTrend({ months: 6 })).summary.previousChangeRate).toBeUndefined()
})

it('부가세 자료는 가맹점을 늘 보내고, 취소가 더 많은 달(음수)과 끝난 달이 없는 기간도 받는다', async () => {
  const amount = { total: -1100, supply: -1000, vat: -100, service: 0, approvedCount: 0, canceledCount: 1 }
  const row = { ...amount, estimated: true }
  const params = { merchantId: 'testmid001', year: 2026, half: 2 } as const
  const fetchSpy = respond({ through: '2026-11-30', total: row, byMethod: [], months: [{ month: '2026-11', ...row }] })
  expect((await fetchVatReport(params)).months[0]?.total).toBe(-1100)
  expect(fetchSpy.mock.calls[0]?.[0]).toBe('/api/reports/vat?merchantId=testmid001&year=2026&half=2')

  respond({ total: { ...row, total: 0, supply: 0, vat: 0 }, byMethod: [], months: [] })
  expect((await fetchVatReport(params)).through).toBeUndefined()
})
