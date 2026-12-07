import { getISODay, startOfISOWeek } from 'date-fns'

import { addDays, addMonths, inSeoul, toDateKey, todayKey } from '@/shared/lib/date'
import { toDate } from '@/shared/lib/format'

/**
 * 리포트 기간: 주간(월~일) 또는 월간(1일~말일). 오늘이 든 기간이 0, 지난 기간이 -1, -2 …(앞으로는 갈 수 없다).
 * 주는 월요일에 시작한다(국내 가맹점 영업 주 기준, 캐시노트·토스 리포트와 같음).
 * 기간 경계 계산은 서버와 화면이 같아야 하므로 여기 한 곳에 둔다(서버가 생기면 `from`만 보내고 서버가 같은 규칙으로 자른다).
 */
export const REPORT_UNITS = ['week', 'month'] as const
export type ReportUnit = (typeof REPORT_UNITS)[number]

/** 지난 기간은 12개(12주·12개월)까지 거슬러 본다. */
export const REPORT_MAX_BACK = 12

/** 기간 전체(양 끝 포함 한국 날짜 키). 진행 중인 기간이면 `to`가 오늘보다 뒤다. */
export type ReportPeriod = { unit: ReportUnit; from: string; to: string }

/** 날짜 키의 요일 번호. 월요일 0 ~ 일요일 6. */
export const mondayIndex = (dateKey: string): number => getISODay(toDate(dateKey), { in: inSeoul }) - 1

export function reportPeriod(unit: ReportUnit, offset: number, today: string = todayKey()): ReportPeriod {
  if (unit === 'week') {
    const from = addDays(toDateKey(startOfISOWeek(toDate(today), { in: inSeoul })), offset * 7)
    return { unit, from, to: addDays(from, 6) }
  }
  const from = addMonths(`${today.slice(0, 7)}-01`, offset)
  return { unit, from, to: addDays(addMonths(from, 1), -1) }
}

/** 바로 앞 기간(비교 대상). */
export function previousPeriod({ unit, from }: ReportPeriod): ReportPeriod {
  if (unit === 'week') {
    const previousFrom = addDays(from, -7)
    return { unit, from: previousFrom, to: addDays(previousFrom, 6) }
  }
  const previousFrom = addMonths(from, -1)
  return { unit, from: previousFrom, to: addDays(from, -1) }
}

/** `from`부터 `to`까지 날짜 키(양 끝 포함). */
export function daysOf(from: string, to: string): string[] {
  const days: string[] = []
  for (let day = from; day <= to; day = addDays(day, 1)) days.push(day)
  return days
}
