import { describe, expect, it } from 'vitest'

import {
  canSummarize,
  transactionListParams,
  transactionSearchParams,
  transactionSearchTerm,
  type TransactionFilters,
} from './transaction-query'

const BASE: TransactionFilters = { from: '2026-12-14', to: '2026-12-20', statuses: [] }

describe('transactionSearchTerm', () => {
  it('1글자(공백 제외)는 보내지 않는다(서버 400)', () => {
    expect(transactionSearchTerm(' a ')).toBeUndefined()
    expect(transactionSearchTerm(undefined)).toBeUndefined()
  })

  it('2글자부터 앞뒤 공백을 빼고 보내고, 50자에서 자른다', () => {
    expect(transactionSearchTerm(' 도시 ')).toBe('도시')
    expect(transactionSearchTerm('9'.repeat(51))).toBe('9'.repeat(50))
  })
})

describe('transactionSearchParams', () => {
  it('조건이 없으면 기간만 값이 있다(상태·범위·카드사·검색어는 빠진다)', () => {
    expect(transactionSearchParams(BASE)).toEqual({
      from: '2026-12-14',
      to: '2026-12-20',
      status: undefined,
      scopeLevel: undefined,
      scopeId: undefined,
      cardIssuer: undefined,
      q: undefined,
    })
  })

  it('여러 상태는 쉼표 한 값, 범위는 단계와 id를 함께 보낸다', () => {
    const params = transactionSearchParams({
      ...BASE,
      statuses: ['canceled', 'partiallyCanceled'],
      scope: { level: 'gid', id: 'G1' },
      cardIssuer: 'shinhan',
      query: ' 100284 ',
    })
    expect(params).toMatchObject({
      status: 'canceled,partiallyCanceled',
      scopeLevel: 'gid',
      scopeId: 'G1',
      cardIssuer: 'shinhan',
      q: '100284',
    })
  })

  it('합계 쿼리에는 정렬·금액이 없고 목록 쿼리에는 금액이 있다', () => {
    const filters: TransactionFilters = { ...BASE, sort: 'oldest', minAmount: 1000 }
    expect(transactionSearchParams(filters)).not.toHaveProperty('sort')
    expect(transactionSearchParams(filters)).not.toHaveProperty('minAmount')
    expect(transactionListParams(filters, { cursor: null })).toMatchObject({ minAmount: 1000 })
  })
})

describe('canSummarize', () => {
  it('합계 API가 받지 않는 상태·금액 조건이 있으면 합계를 두지 않는다', () => {
    expect(canSummarize({ ...BASE, cardIssuer: 'shinhan', query: '도시' })).toBe(true)
    expect(canSummarize({ ...BASE, statuses: ['canceled'] })).toBe(false)
    expect(canSummarize({ ...BASE, minAmount: 0 })).toBe(false)
    expect(canSummarize({ ...BASE, maxAmount: 1000 })).toBe(false)
  })
})

describe('transactionListParams', () => {
  it('최신순은 기본이라 빼고 오래된순만 보낸다. 첫 페이지는 커서가 없다', () => {
    expect(transactionListParams({ ...BASE, sort: 'latest' }, { cursor: null })).toMatchObject({
      sort: undefined,
      cursor: undefined,
    })
    expect(transactionListParams({ ...BASE, sort: 'oldest' }, { cursor: 'abc', size: 20 })).toMatchObject({
      sort: 'oldest',
      cursor: 'abc',
      size: 20,
    })
  })
})
