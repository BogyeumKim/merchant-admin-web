// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'

import type { AccountScope } from '@/entities/merchant'

import { resolveSections } from './availability'
import { MENU_CATALOG, type TabId } from './catalog'

const scope = (permissions: Pick<AccountScope, 'paymentRequestAllowed' | 'prepayAllowed'>): AccountScope => ({
  displayName: '테스트 가맹점 본사',
  levels: ['mid'],
  merchantCount: 1,
  paymentTypes: [],
  features: {
    smsRequest: 'unavailable',
    kakaoRequest: 'notApplicable',
    keyinRequest: 'suspended',
    cashReceipt: 'notApplicable',
    cancelRequest: 'available',
  },
  ...permissions,
})
const ids = (tab: TabId, value: AccountScope | undefined) =>
  resolveSections(MENU_CATALOG[tab].sections, value).map(({ section, items }) => [
    section.id,
    ...items.map(({ item }) => item.id),
  ])

const WITHOUT_PAYMENT_REQUEST = [['inquiry', 'history', 'failed', 'cancel-requests', 'cash-receipts', 'sales-report']]

describe('resolveSections', () => {
  it('계정이 쓸 수 있으면 가맹점 기능이 꺼진 메뉴도 빼지 않는다', () => {
    const allowed = scope({ paymentRequestAllowed: true, prepayAllowed: true })
    for (const tab of ['transactions', 'settlement'] as const) {
      expect(ids(tab, allowed)).toEqual(
        MENU_CATALOG[tab].sections.map((section) => [section.id, ...section.items.map((item) => item.id)]),
      )
    }
  })

  it('요청 기능이 꺼져도 발송 내역은 막히지 않는다', () => {
    const items = resolveSections(
      MENU_CATALOG.transactions.sections,
      scope({ paymentRequestAllowed: true, prepayAllowed: true }),
    ).flatMap((section) => section.items)
    const status = (id: string) => items.find(({ item }) => item.id === id)?.status
    expect([status('sms-request'), status('kakao-request')]).toEqual(['unavailable', 'notApplicable'])
    expect([status('sms-history'), status('kakao-history')]).toEqual(['available', 'available'])
  })

  it('결제 요청을 쓸 수 없는 계정에는 요청·발송 내역을 빼고 빈 묶음도 뺀다', () => {
    const value = scope({ paymentRequestAllowed: false, prepayAllowed: true })
    expect(ids('transactions', value)).toEqual(WITHOUT_PAYMENT_REQUEST)
    expect(ids('settlement', value)[0]).toContain('prepayments')
  })

  it('선지급을 쓸 수 없는 계정에는 선지급 내역만 뺀다', () => {
    const value = scope({ paymentRequestAllowed: true, prepayAllowed: false })
    expect(ids('settlement', value)[0]).toEqual(['deposit', 'history', 'payout-holds'])
    expect(ids('transactions', value)).toHaveLength(MENU_CATALOG.transactions.sections.length)
  })

  it('상태를 못 받았으면 권한이 필요한 메뉴는 그리지 않는다(보였다가 사라지지 않게)', () => {
    expect(ids('transactions', undefined)).toEqual(WITHOUT_PAYMENT_REQUEST)
  })
})
