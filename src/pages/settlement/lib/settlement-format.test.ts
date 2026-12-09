import { describe, expect, it } from 'vitest'

import { addMonthKey, formatDateRange, latestOpenMonth } from './settlement-format'

// 날짜 안 빈칸은 줄바꿈 없는 빈칸(U+00A0)이다. 읽기 쉽게 일반 빈칸으로 바꿔 비교한다.
const plain = (text: string) => text.replaceAll('\u00a0', ' ')

describe('formatDateRange', () => {
  it('날짜 안에서는 줄이 꺾이지 않는다', () => {
    expect(formatDateRange('2026-11-26', '2026-11-27', 'en')).toBe('Nov\u00a026 ~ Nov\u00a027')
  })

  it('하루면 날짜 하나', () => {
    expect(plain(formatDateRange('2026-11-30', '2026-11-30', 'ko'))).toBe('11월 30일')
    expect(plain(formatDateRange('2026-11-30', '2026-11-30', 'en'))).toBe('Nov 30')
  })

  it('기간', () => {
    expect(plain(formatDateRange('2026-11-26', '2026-11-27', 'ko'))).toBe('11월 26일 ~ 11월 27일')
    expect(plain(formatDateRange('2026-11-26', '2026-11-27', 'en'))).toBe('Nov 26 ~ Nov 27')
  })

  it('해를 넘는 기간·윤일', () => {
    expect(plain(formatDateRange('2026-12-31', '2027-01-01', 'ko'))).toBe('12월 31일 ~ 1월 1일')
    expect(plain(formatDateRange('2028-02-28', '2028-02-29', 'en'))).toBe('Feb 28 ~ Feb 29')
  })
})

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
