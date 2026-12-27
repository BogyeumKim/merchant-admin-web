import { expect, it } from 'vitest'

import type { Translate } from '@/shared/i18n'

import { cardTitle, productText, transactionRowText } from './text'

const t = ((key: string, vars?: { no: string }) => (vars ? `${key} ${vars.no}` : key)) as unknown as Translate

it('아는 카드사는 키로 이름을 붙이고, 기타는 서버 이름, 모르면 끝자리만 쓴다', () => {
  expect(cardTitle(t, { cardIssuer: 'kb', cardIssuerName: '국민', maskedCardNo: '1234' })).toBe('tx.issuer.kb *1234')
  expect(cardTitle(t, { cardIssuer: 'other', cardIssuerName: '예시카드' })).toBe('예시카드')
  expect(cardTitle(t, { maskedCardNo: '1234' })).toBe('*1234')
  expect(cardTitle(t, {})).toBeUndefined()
})

it('단말기 번호는 상품명이 없을 때만 쓴다', () => {
  expect(productText(t, { productName: '테스트 상품', terminalNo: '0000000001' })).toBe('테스트 상품')
  expect(productText(t, { terminalNo: '0000000001' })).toBe('tx.row.terminal 0000000001')
  expect(productText(t, {})).toBeUndefined()
})

const product = { productName: '테스트 상품' }
const card = { cardIssuer: 'kb', cardIssuerName: '국민', maskedCardNo: '1234' } as const
const pay = { payType: 'easyPay', easyPayProviderName: '예시페이' } as const
const CARD = 'tx.issuer.kb *1234'

it.each([
  [
    '상품명·페이·카드가 다 있음',
    { ...product, ...card, ...pay },
    { title: '테스트 상품', easyPay: '예시페이', card: CARD },
  ],
  ['상품명 없음', { ...card, ...pay }, { title: CARD, easyPay: '예시페이' }],
  ['카드 없음', { ...product, ...pay }, { title: '테스트 상품', easyPay: '예시페이' }],
  ['페이만 있음', pay, { title: '예시페이' }],
  ['회사 모르는 간편결제', { payType: 'easyPay' }, { title: 'tx.payType.easyPay' }],
  [
    '회사 모르는 간편결제 + 상품명',
    { ...product, payType: 'easyPay' },
    { title: '테스트 상품', easyPay: 'tx.payType.easyPay' },
  ],
  [
    '결제 유형을 몰라도 페이 이름은 씀',
    { ...product, easyPayProviderName: '예시페이' },
    { title: '테스트 상품', easyPay: '예시페이' },
  ],
  [
    '단말기: 번호는 제목이 되지 않음',
    { ...card, payType: 'terminal', terminalNo: '01' },
    { title: CARD, terminal: 'tx.row.terminal 01' },
  ],
  [
    '단말기: 카드도 모름',
    { payType: 'terminal', terminalNo: '01' },
    { title: 'tx.payType.terminal', terminal: 'tx.row.terminal 01' },
  ],
  ['상품명이 있으면 단말기 번호는 뺌', { ...product, ...card, terminalNo: '01' }, { title: '테스트 상품', card: CARD }],
  ['키인', { ...product, ...card, payType: 'keyIn' }, { title: '테스트 상품', card: CARD }],
  ['온라인', { ...card, payType: 'online' }, { title: CARD }],
  ['정기결제', { payType: 'billing' }, { title: 'tx.payType.billing' }],
  // 카드사 자리에 회사 이름이 온 옛 응답: 실제 기타 카드사와 구분할 수 없어 받은 대로 카드로 보인다.
  [
    '카드사 자리의 다른 이름',
    { payType: 'easyPay', cardIssuer: 'other', cardIssuerName: '예시페이' },
    { title: '예시페이', easyPay: 'tx.payType.easyPay' },
  ],
  // 두 자리에 같은 이름이 와도 한 번만 보인다.
  [
    '카드사 자리와 회사가 같은 이름',
    { ...pay, cardIssuer: 'other', cardIssuerName: '예시페이' },
    { title: '예시페이' },
  ],
  ['아무 값도 없음', {}, {}],
] as const)('거래 줄: %s', (_, tx, expected) => {
  expect(transactionRowText(t, tx)).toEqual(expected)
})
