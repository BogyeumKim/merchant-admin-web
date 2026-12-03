import { BUSINESS_TIME_ZONE, toDate } from './format'

/**
 * 날짜 키(`YYYY-MM-DD`, 한국 날짜)로 다루는 계산. 기간 필터 값과 API 파라미터, 날짜별 묶음에 같은 키를 쓴다.
 * 키끼리의 계산은 UTC로 해서 기기 시간대·서머타임의 영향을 받지 않는다.
 */
const keyFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: BUSINESS_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

/** 서버 시각(ISO·epoch ms) → 한국 날짜 키. en-CA 형식이 곧 YYYY-MM-DD다. */
export const toDateKey = (input: string | number | Date) => keyFormat.format(toDate(input))

export const todayKey = (now: Date = new Date()) => toDateKey(now)

function keyToUtc(key: string): Date {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1))
}

const utcToKey = (date: Date) => date.toISOString().slice(0, 10)

export function addDays(key: string, days: number): string {
  const date = keyToUtc(key)
  date.setUTCDate(date.getUTCDate() + days)
  return utcToKey(date)
}

/** 달을 더한다. 말일 보정: 3월 31일 - 1개월 = 2월 28(29)일. */
export function addMonths(key: string, months: number): string {
  const date = keyToUtc(key)
  const day = date.getUTCDate()
  date.setUTCDate(1)
  date.setUTCMonth(date.getUTCMonth() + months)
  const lastDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate()
  date.setUTCDate(Math.min(day, lastDay))
  return utcToKey(date)
}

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
 * (시간대 변환 없이: 한국 날짜 키 "2026-11-29"는 어느 기기에서든 29일 칸).
 */
export function dateKeyToCalendarDate(key: string): Date {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1)
}

export const calendarDateToKey = (date: Date): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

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
  const last = addDays(addMonths(from, 1), -1)
  return { from, to: last < today ? last : today }
}
