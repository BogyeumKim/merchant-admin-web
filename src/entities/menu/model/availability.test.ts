// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'

import { LAUNCH_KEYS, type AccountScope, type LaunchKey } from '@/entities/merchant'

import { resolveSections } from './availability'
import { MENU_CATALOG, type TabId } from './catalog'

const launch = (open: readonly LaunchKey[]) =>
  Object.fromEntries(LAUNCH_KEYS.map((key) => [key, open.includes(key)])) as AccountScope['launchFeatures']

const scope = (
  permissions: Pick<AccountScope, 'paymentRequestAllowed' | 'prepayAllowed'>,
  open: readonly LaunchKey[] = LAUNCH_KEYS,
): AccountScope => ({
  launchFeatures: launch(open),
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

  it.each([
    ['응답 전·실패', undefined],
    ['스위치가 모두 꺼짐', scope({ paymentRequestAllowed: true, prepayAllowed: true }, [])],
  ])('%s: 조건이 있는 메뉴를 모두 숨긴다', (_, value) => {
    expect(ids('transactions', value)).toEqual([['inquiry', 'history', 'failed', 'sales-report']])
    expect(ids('settlement', value)[0]).toEqual(['deposit', 'history', 'payout-holds'])
    expect(ids('menu', value)[1]).toEqual(['support', 'notices', 'interest-free', 'faq'])
  })

  it('약관은 서버 API가 없어 스위치가 모두 켜져도 숨긴다', () => {
    expect(ids('menu', scope({ paymentRequestAllowed: true, prepayAllowed: true })).flat()).not.toContain('terms')
  })

  it('문자만 열면 문자 요청과 발송 내역만 나온다', () => {
    const value = scope({ paymentRequestAllowed: true, prepayAllowed: true }, ['smsRequest'])
    expect(ids('transactions', value)[1]).toEqual(['payment-request', 'sms-request', 'sms-history'])
  })

  it.each([
    ['켜지면 보인다', ['notifications'], true],
    ['꺼지면 뺀다', [], false],
  ] as const)('설정의 "알림" 키워드는 알림함 스위치가 %s', (_, open, shown) => {
    const value = scope({ paymentRequestAllowed: true, prepayAllowed: true }, open)
    const settings = resolveSections(MENU_CATALOG.menu.sections, value)
      .flatMap((section) => section.items)
      .find(({ item }) => item.id === 'settings')
    expect(settings?.item.keywords?.includes('menuKeyword.notifications')).toBe(shown)
    expect(settings?.item.keywords).toContain('menuKeyword.password')
  })

  it('카카오톡 상담은 주소가 있을 때만 그 주소로 나온다', () => {
    const items = resolveSections(MENU_CATALOG.menu.sections, undefined, 'https://pf.kakao.com/_test').flatMap(
      (section) => section.items,
    )
    expect(items.find(({ item }) => item.id === 'kakao-channel')?.item).toMatchObject({
      href: 'https://pf.kakao.com/_test',
    })
  })
})
