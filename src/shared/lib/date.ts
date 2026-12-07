import { tz } from '@date-fns/tz'
import { addDays as addDaysTo, addMonths as addMonthsTo, format, lastDayOfMonth, parseISO } from 'date-fns'

import { BUSINESS_TIME_ZONE, toDate } from './format'

/**
 * 날짜 키(`YYYY-MM-DD`, 한국 날짜)로 다루는 계산. 기간 필터 값과 API 파라미터, 날짜별 묶음에 같은 키를 쓴다.
 * 계산은 date-fns로 하되 `{ in: inSeoul }`로 한국 달력에서 한다(기기 시간대·서머타임의 영향을 받지 않는다).
 * 키는 `toDate`(shared/lib/format, 키 → 한국 자정) 한 곳으로 읽고 `toDateKey`로 돌린다.
 */
export const inSeoul = tz(BUSINESS_TIME_ZONE)

const KEY_FORMAT = 'yyyy-MM-dd'

/** 서버 시각(ISO·epoch ms)·Date → 한국 날짜 키. */
export const toDateKey = (input: string | number | Date) => format(toDate(input), KEY_FORMAT, { in: inSeoul })

export const todayKey = (now: Date = new Date()) => toDateKey(now)

export const addDays = (key: string, days: number): string => toDateKey(addDaysTo(toDate(key), days, { in: inSeoul }))

/** 달을 더한다. 말일 보정: 3월 31일 - 1개월 = 2월 28(29)일(date-fns `addMonths`와 같은 규칙). */
export const addMonths = (key: string, months: number): string =>
  toDateKey(addMonthsTo(toDate(key), months, { in: inSeoul }))

/** 기간 필터 프리셋. "직접 선택"은 화면이 `{ from, to }`를 따로 받는다. */
export const PERIOD_PRESETS = ['today', 'week', 'month', 'threeMonths'] as const
export type PeriodPreset = (typeof PERIOD_PRESETS)[number]
export type DateRange = { from: string; to: string }

/** 오늘을 포함한 기간(양 끝 포함). week = 오늘 포함 7일("최근 7일"), month = 한 달 전 다음 날부터. */
export function periodRange(preset: PeriodPreset, now: Date = new Date()): DateRange {
  const to = todayKey(now)
  switch (preset) {
    case 'today':
      return { from: to, to }
    case 'week':
      return { from: addDays(to, -6), to }
    case 'month':
      return { from: addDays(addMonths(to, -1), 1), to }
    case 'threeMonths':
      return { from: addDays(addMonths(to, -3), 1), to }
  }
}

/** 이미 시간순으로 정렬된 목록을 한국 날짜별로 묶는다(순서 유지). 무한 스크롤의 여러 페이지를 합친 뒤 부른다. */
export function groupByDay<T>(items: readonly T[], getTime: (item: T) => string): { dateKey: string; items: T[] }[] {
  const groups: { dateKey: string; items: T[] }[] = []
  for (const item of items) {
    const dateKey = toDateKey(getTime(item))
    const last = groups.at(-1)
    if (last?.dateKey === dateKey) last.items.push(item)
    else groups.push({ dateKey, items: [item] })
  }
  return groups
}

/**
 * 날짜 키 ↔ 달력(react-day-picker)용 Date. 달력은 기기 시간대의 자정 Date로 칸을 그리므로 키의 연·월·일을 그대로 옮긴다
 * (시간대 변환 없이: 한국 날짜 키 "2026-11-29"는 어느 기기에서든 29일 칸). date-fns `parseISO`·`format`은 `in` 없이
 * 기기 시간대로 읽고 쓰므로 여기서는 `inSeoul`을 붙이지 않는다.
 */
export const dateKeyToCalendarDate = (key: string): Date => parseISO(key)

export const calendarDateToKey = (date: Date): string => format(date, KEY_FORMAT)

/** 날짜 키의 달 키(`YYYY-MM`). */
export const monthKeyOf = (dateKey: string) => dateKey.slice(0, 7)

/** 오늘이 든 달부터 거슬러 `count`개의 달 키(최근 달이 먼저). */
export function recentMonthKeys(count: number, today: string = todayKey()): string[] {
  const first = `${monthKeyOf(today)}-01`
  return Array.from({ length: count }, (_, index) => monthKeyOf(addMonths(first, -index)))
}

/** 한 달의 날짜 범위(양 끝 포함). 진행 중인 달은 오늘까지(앞으로의 날짜를 조회·발급하지 않게). */
export function monthRange(monthKey: string, today: string = todayKey()): DateRange {
  const from = `${monthKey}-01`
  const last = toDateKey(lastDayOfMonth(toDate(from), { in: inSeoul }))
  return { from, to: last < today ? last : today }
}
