import { describe, expect, it } from 'vitest'

import {
  formatDateGroupHeading,
  formatDateLabel,
  formatDateTimeLabel,
  formatDayHeading,
  formatMonthDay,
  formatMonthDayRange,
  formatMonthLabel,
  formatMonthName,
  formatWeekday,
  formatYearMonth,
  toDate,
  weekdayNames,
} from './format'

describe('toDate: 서버 값 → Date', () => {
  it('날짜만 있는 문자열은 한국 자정', () => {
    expect(toDate('2026-12-07').toISOString()).toBe('2026-12-06T15:00:00.000Z')
    expect(toDate('2028-02-29').toISOString()).toBe('2028-02-28T15:00:00.000Z')
  })

  it('오프셋 없는 시각은 한국 시각', () => {
    expect(toDate('2026-12-07T00:00:00').toISOString()).toBe('2026-12-06T15:00:00.000Z')
    expect(toDate('2026-12-07T09:30').toISOString()).toBe('2026-12-07T00:30:00.000Z')
  })

  it('오프셋이 있는 시각·epoch ms는 그대로', () => {
    expect(toDate('2026-12-07T00:00:00Z').toISOString()).toBe('2026-12-07T00:00:00.000Z')
    expect(toDate(0).toISOString()).toBe('1970-01-01T00:00:00.000Z')
  })
})

// 날짜 키 표기는 한국 날짜 그대로 보여야 한다(기기 시간대 America/New_York에서도 하루 밀리지 않는다).
describe('날짜 키 표기', () => {
  it('formatMonthDay', () => {
    expect(formatMonthDay('2026-12-03', 'ko')).toBe('12월 3일')
    expect(formatMonthDay('2026-12-03', 'en')).toBe('Dec 3')
    expect(formatMonthDay('2027-01-01', 'ko')).toBe('1월 1일')
    expect(formatMonthDay('2028-02-29', 'en')).toBe('Feb 29')
  })

  it('formatYearMonth: 날짜 키·달 키', () => {
    expect(formatYearMonth('2026-11', 'ko')).toBe('2026년 11월')
    expect(formatYearMonth('2026-11', 'en')).toBe('November 2026')
    expect(formatYearMonth('2026-12-31', 'ko')).toBe('2026년 12월')
    expect(formatYearMonth('2027-01-01', 'en')).toBe('January 2027')
  })

  it('formatDayHeading·formatDateGroupHeading', () => {
    expect(formatDayHeading('2026-11-29', 'ko')).toBe('11월 29일 (일)')
    expect(formatDayHeading('2026-11-29', 'en')).toBe('Sun, Nov 29')
    expect(formatDateGroupHeading('2026-11-29', 'ko')).toBe('11월 29일 일요일')
    expect(formatDateGroupHeading('2026-11-29', 'en')).toBe('Sunday, November 29')
  })

  it('formatMonthName·formatMonthLabel', () => {
    expect(formatMonthName('2026-12', 'ko')).toBe('12월')
    expect(formatMonthName('2026-12', 'en')).toBe('December')
    expect(formatMonthName('2026-12', 'en', 'short')).toBe('Dec')
    expect(formatMonthName('2026-01', 'ko', 'short')).toBe('1월')
    expect(formatMonthLabel('2026-11', 'ko', '2026-12')).toBe('11월')
    expect(formatMonthLabel('2025-11', 'ko', '2026-12')).toBe('2025년 11월')
  })

  it('formatWeekday', () => {
    expect(formatWeekday('2026-12-07', 'ko')).toBe('월')
    expect(formatWeekday('2026-12-07', 'ko', 'long')).toBe('월요일')
    expect(formatWeekday('2026-12-07', 'en', 'narrow')).toBe('M')
    expect(formatWeekday('2028-02-29', 'en')).toBe('Tue')
    expect(formatWeekday('2027-01-03', 'en', 'long')).toBe('Sunday')
  })

  it('weekdayNames: 일요일부터 7개', () => {
    const ko = weekdayNames('ko')
    expect(ko).toHaveLength(7)
    expect(ko[0]).toEqual({ narrow: '일', long: '일요일' })
    expect(weekdayNames('en')[6]).toEqual({ narrow: 'S', long: 'Saturday' })
  })
})

describe('화면 날짜 표기: 한국 자정 근처', () => {
  const now = Date.parse('2026-12-07T03:00:00Z')

  it('formatDateLabel', () => {
    expect(formatDateLabel('2026-12-07', 'ko', now)).toBe('12월 7일 (월)')
    expect(formatDateLabel('2026-12-06T15:00:00Z', 'ko', now)).toBe('12월 7일 (월)')
    expect(formatDateLabel('2026-12-06T14:59:59Z', 'ko', now)).toBe('12월 6일 (일)')
    expect(formatDateLabel('2025-12-07', 'ko', now)).toBe('2025년 12월 7일 (일)')
    expect(formatDateLabel('2026-12-07', 'en', now)).toBe('Mon, Dec 7')
  })

  it('formatDateTimeLabel: 연이 바뀌는 한국 자정', () => {
    expect(formatDateTimeLabel('2026-12-06T08:34:00', 'ko', now)).toBe('12월 6일 08:34')
    expect(formatDateTimeLabel('2025-12-31T14:59:00Z', 'ko', now)).toBe('2025년 12월 31일 23:59')
    expect(formatDateTimeLabel('2025-12-31T15:00:00Z', 'ko', now)).toBe('1월 1일 00:00')
  })
})

it('날짜 기간은 같은 달이면 달을 한 번만, 해를 넘으면 연도까지 쓴다', () => {
  expect(formatMonthDayRange('2026-12-04', '2026-12-06', 'ko')).toBe('12월 4일~6일')
  expect(formatMonthDayRange('2026-12-04', '2026-12-04', 'ko')).toBe('12월 4일')
  expect(formatMonthDayRange('2026-12-31', '2027-01-01', 'ko')).toBe('2026년 12월 31일~2027년 1월 1일')
})
