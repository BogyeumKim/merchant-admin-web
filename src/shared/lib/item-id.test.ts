import { describe, expect, it } from 'vitest'

import { isItemId } from './item-id'

describe('isItemId: 상세 주소·API 경로의 항목 id', () => {
  it.each([
    'QATID00001397', // 서버 거래 id
    'TX20261207001',
    'stl-2026-12-01-01',
    'notice-installment-202612',
    'TESTMID0001',
    'a',
    'a'.repeat(64),
  ])('받는다: %s', (id) => {
    expect(isItemId(id)).toBe(true)
  })

  it.each(['', 'a'.repeat(65), '..', 'a/b', '../summary', 'a.b', '%2e%2e', 'a b', 'a?b=1', 'a#b', 'a\\b', '거래'])(
    '거부한다: %s',
    (id) => {
      expect(isItemId(id)).toBe(false)
    },
  )
})
