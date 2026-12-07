import { describe, expect, it } from 'vitest'

import {
  addDays,
  addMonths,
  calendarDateToKey,
  dateKeyToCalendarDate,
  groupByDay,
  monthKeyOf,
  monthRange,
  periodRange,
  recentMonthKeys,
  toDateKey,
  todayKey,
} from './date'

// 실행 시간대는 vitest.config.ts가 America/New_York으로 고정한다(한국과 날짜가 갈리는 시간대에서도 키가 맞는지 본다).
describe('테스트 환경', () => {
  it('기기 시간대가 한국이 아니다', () => {
    expect(new Date(2026, 0, 1).getTimezoneOffset()).toBe(300)
  })
})

describe('toDateKey: 한국 날짜 키', () => {
  it('UTC 15:00이 한국 자정 경계다', () => {
    expect(toDateKey('2026-12-06T14:59:59.999Z')).toBe('2026-12-06')
    expect(toDateKey('2026-12-06T15:00:00Z')).toBe('2026-12-07')
  })

  it('연말 자정 경계에서 해가 바뀐다', () => {
    expect(toDateKey('2026-12-31T14:59:59Z')).toBe('2026-12-31')
    expect(toDateKey('2026-12-31T15:00:00Z')).toBe('2027-01-01')
  })

  it('오프셋 없는 서버 시각은 한국 시각으로 읽는다', () => {
    expect(toDateKey('2026-12-07T00:00:00')).toBe('2026-12-07')
    expect(toDateKey('2026-12-06T23:59:59')).toBe('2026-12-06')
    expect(toDateKey('2026-12-07T00:00')).toBe('2026-12-07')
  })

  it('날짜만 있는 문자열·epoch ms·Date를 받는다', () => {
    expect(toDateKey('2028-02-29')).toBe('2028-02-29')
    expect(toDateKey(Date.UTC(2026, 11, 6, 15))).toBe('2026-12-07')
    expect(toDateKey(new Date('2026-12-06T15:00:00+09:00'))).toBe('2026-12-06')
  })

  it('todayKey는 주어진 순간의 한국 날짜다', () => {
    expect(todayKey(new Date('2026-12-31T14:59:59.999Z'))).toBe('2026-12-31')
    expect(todayKey(new Date('2026-12-31T15:00:00Z'))).toBe('2027-01-01')
  })
})

describe('addDays', () => {
  it('월·연을 넘는다', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31')
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01')
  })

  it('윤년 2월', () => {
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
    expect(addDays('2028-02-29', 1)).toBe('2028-03-01')
    expect(addDays('2027-02-28', 1)).toBe('2027-03-01')
    expect(addDays('2028-03-01', -1)).toBe('2028-02-29')
  })

  it('기기 시간대의 서머타임 전환일에도 하루씩 간다', () => {
    expect(addDays('2026-03-07', 1)).toBe('2026-03-08')
    expect(addDays('2026-03-08', 1)).toBe('2026-03-09')
    expect(addDays('2026-11-01', 1)).toBe('2026-11-02')
  })

  it('0일과 큰 값', () => {
    expect(addDays('2026-12-07', 0)).toBe('2026-12-07')
    expect(addDays('2026-01-01', 365)).toBe('2027-01-01')
    expect(addDays('2028-01-01', 366)).toBe('2029-01-01')
  })
})

describe('addMonths: 말일 보정', () => {
  it('1월 31일 + 1개월 = 2월 말일', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28')
    expect(addMonths('2028-01-31', 1)).toBe('2028-02-29')
  })

  it('3월 31일 - 1개월 = 2월 말일', () => {
    expect(addMonths('2026-03-31', -1)).toBe('2026-02-28')
    expect(addMonths('2028-03-31', -1)).toBe('2028-02-29')
  })

  it('31일 → 30일까지인 달', () => {
    expect(addMonths('2026-05-31', 1)).toBe('2026-06-30')
    expect(addMonths('2026-10-31', -1)).toBe('2026-09-30')
  })

  it('윤일 ± 12개월은 평년 2월 28일', () => {
    expect(addMonths('2028-02-29', 12)).toBe('2029-02-28')
    expect(addMonths('2028-02-29', -12)).toBe('2027-02-28')
    expect(addMonths('2028-02-29', 48)).toBe('2032-02-29')
  })

  it('연을 넘는다', () => {
    expect(addMonths('2026-12-15', 1)).toBe('2027-01-15')
    expect(addMonths('2026-01-15', -1)).toBe('2025-12-15')
    expect(addMonths('2026-12-31', -13)).toBe('2025-11-30')
    expect(addMonths('2026-12-07', 0)).toBe('2026-12-07')
  })
})

describe('periodRange: 오늘 포함, 양 끝 포함', () => {
  // 한국 2026-12-07 12:00
  const noon = new Date('2026-12-07T03:00:00Z')

  it('프리셋별 범위', () => {
    expect(periodRange('today', noon)).toEqual({ from: '2026-12-07', to: '2026-12-07' })
    expect(periodRange('week', noon)).toEqual({ from: '2026-12-01', to: '2026-12-07' })
    expect(periodRange('month', noon)).toEqual({ from: '2026-11-08', to: '2026-12-07' })
    expect(periodRange('threeMonths', noon)).toEqual({ from: '2026-09-08', to: '2026-12-07' })
  })

  it('한국 자정을 막 지나면 다음 날이 오늘이다', () => {
    expect(periodRange('today', new Date('2026-12-06T14:59:59Z'))).toEqual({ from: '2026-12-06', to: '2026-12-06' })
    expect(periodRange('today', new Date('2026-12-06T15:00:00Z'))).toEqual({ from: '2026-12-07', to: '2026-12-07' })
  })

  it('월말·윤년의 한 달 전', () => {
    // 3월 31일 - 1개월 = 2월 28일 → 다음 날 3월 1일
    expect(periodRange('month', new Date('2026-03-31T03:00:00Z'))).toEqual({ from: '2026-03-01', to: '2026-03-31' })
    expect(periodRange('month', new Date('2028-03-30T03:00:00Z'))).toEqual({ from: '2028-03-01', to: '2028-03-30' })
    expect(periodRange('threeMonths', new Date('2026-03-31T03:00:00Z'))).toEqual({
      from: '2026-01-01',
      to: '2026-03-31',
    })
  })

  it('최근 7일이 해를 넘는다', () => {
    expect(periodRange('week', new Date('2027-01-03T03:00:00Z'))).toEqual({ from: '2026-12-28', to: '2027-01-03' })
  })
})

describe('groupByDay', () => {
  it('한국 날짜로 묶고 순서를 지킨다', () => {
    const items = [
      { id: 'a', at: '2026-12-07T00:30:00' },
      { id: 'b', at: '2026-12-06T15:00:00Z' },
      { id: 'c', at: '2026-12-06T14:59:59Z' },
      { id: 'd', at: '2026-12-06T01:00:00' },
    ]
    expect(groupByDay(items, (item) => item.at)).toEqual([
      { dateKey: '2026-12-07', items: [items[0], items[1]] },
      { dateKey: '2026-12-06', items: [items[2], items[3]] },
    ])
  })

  it('빈 목록', () => {
    expect(groupByDay([], () => '')).toEqual([])
  })
})

describe('달력용 Date ↔ 키', () => {
  it('키의 연·월·일을 기기 시간대 자정으로 옮긴다', () => {
    const date = dateKeyToCalendarDate('2028-02-29')
    expect([date.getFullYear(), date.getMonth(), date.getDate(), date.getHours()]).toEqual([2028, 1, 29, 0])
  })

  it('왕복해도 같은 키', () => {
    for (const key of ['2026-01-01', '2026-03-08', '2026-11-01', '2026-12-31', '2028-02-29']) {
      expect(calendarDateToKey(dateKeyToCalendarDate(key))).toBe(key)
    }
  })

  it('기기 시간대 Date의 날짜를 키로', () => {
    expect(calendarDateToKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
  })
})

describe('달 키', () => {
  it('monthKeyOf', () => {
    expect(monthKeyOf('2026-12-07')).toBe('2026-12')
  })

  it('recentMonthKeys: 이번 달부터 거슬러, 연을 넘는다', () => {
    expect(recentMonthKeys(3, '2026-01-31')).toEqual(['2026-01', '2025-12', '2025-11'])
    const thirteen = recentMonthKeys(13, '2026-12-07')
    expect(thirteen).toHaveLength(13)
    expect(thirteen.at(-1)).toBe('2025-12')
  })

  it('monthRange: 1일~말일, 진행 중인 달은 오늘까지', () => {
    expect(monthRange('2028-02', '2028-12-07')).toEqual({ from: '2028-02-01', to: '2028-02-29' })
    expect(monthRange('2027-02', '2028-12-07')).toEqual({ from: '2027-02-01', to: '2027-02-28' })
    expect(monthRange('2026-12', '2026-12-07')).toEqual({ from: '2026-12-01', to: '2026-12-07' })
    expect(monthRange('2026-12', '2026-12-31')).toEqual({ from: '2026-12-01', to: '2026-12-31' })
    expect(monthRange('2026-12', '2027-01-01')).toEqual({ from: '2026-12-01', to: '2026-12-31' })
  })
})
