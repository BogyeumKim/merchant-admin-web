import { expect, it } from 'vitest'

import type { Translate } from '@/shared/i18n'

import { cardTitle, productText } from './text'

const t = ((key: string, vars?: { no: string }) => (vars ? `${key} ${vars.no}` : key)) as unknown as Translate

it('아는 카드사는 키로 이름을 붙이고, 기타는 서버 이름, 모르면 끝자리만 쓴다', () => {
  expect(cardTitle(t, { cardIssuer: 'kb', cardIssuerName: '국민', maskedCardNo: '1234' })).toBe('tx.issuer.kb *1234')
  expect(cardTitle(t, { cardIssuer: 'other', cardIssuerName: '예시페이' })).toBe('예시페이')
  expect(cardTitle(t, { maskedCardNo: '1234' })).toBe('*1234')
  expect(cardTitle(t, {})).toBeUndefined()
})

it('단말기 번호는 상품명이 없을 때만 쓴다', () => {
  expect(productText(t, { productName: '테스트 상품', terminalNo: '0000000001' })).toBe('테스트 상품')
  expect(productText(t, { terminalNo: '0000000001' })).toBe('tx.row.terminal 0000000001')
  expect(productText(t, {})).toBeUndefined()
})
