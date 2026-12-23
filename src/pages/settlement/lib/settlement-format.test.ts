import { describe, expect, it } from 'vitest'

import { addMonthKey, latestOpenMonth } from './settlement-format'

describe('addMonthKey', () => {
  it('연을 넘는다', () => {
    expect(addMonthKey('2026-12', 1)).toBe('2027-01')
    expect(addMonthKey('2026-01', -1)).toBe('2025-12')
    expect(addMonthKey('2026-03', -12)).toBe('2025-03')
    expect(addMonthKey('2026-02', 0)).toBe('2026-02')
  })
})

describe('latestOpenMonth', () => {
  it('이번 달과 입금 예정 달 중 늦은 쪽', () => {
    expect(latestOpenMonth('2026-12', null)).toBe('2026-12')
    expect(latestOpenMonth('2026-12', undefined)).toBe('2026-12')
    expect(latestOpenMonth('2026-12', '2026-12-31')).toBe('2026-12')
    expect(latestOpenMonth('2026-12', '2027-01-04')).toBe('2027-01')
    expect(latestOpenMonth('2026-12', '2026-11-30')).toBe('2026-12')
  })
})
