import { dummyAccountDailySales } from '@/entities/merchant'
import { addDays, todayKey } from '@/shared/lib/date'

import type { SettlementCalendar, SettlementStatus } from './settlement-api'

/**
 * 정산 더미: 앱 밖 개발 브라우저의 정산 탭 달력과 가짜 알림이 쓴다.
 * 일정산 D+1 영업일을 가정한다: 영업일의 입금은 직전 영업일 매출이고, 월요일 입금은 금·토·일 매출을 합친다.
 */

const DAYS_BACK = 400
/** 수수료 + 수수료 부가세가 매출에서 차지하는 몫. */
const DEDUCTION_RATE = 0.021 * 1.1

const isWeekend = (key: string) => {
  const day = new Date(`${key}T00:00:00Z`).getUTCDay()
  return day === 0 || day === 6
}

const round10 = (value: number) => Math.round(value / 10) * 10
const monthOf = (key: string) => key.slice(0, 7)

export type DummyDeposit = { date: string; status: SettlementStatus; amount: number }

let cache: { today: string; rows: DummyDeposit[] } | null = null

/** 약 13개월 전부터 오늘 매출이 들어갈 입금일까지, 입금일 최근순 계정 전체 입금. */
export function dummyDeposits(): DummyDeposit[] {
  const today = todayKey()
  if (cache?.today === today) return cache.rows
  const rows: DummyDeposit[] = []
  let sales = 0
  for (let day = addDays(today, -DAYS_BACK); ; day = addDays(day, 1)) {
    if (!isWeekend(day)) {
      if (sales > 0) {
        rows.push({
          date: day,
          status: day >= today ? 'scheduled' : 'settled',
          amount: round10(sales * (1 - DEDUCTION_RATE)),
        })
      }
      sales = 0
      if (day > today) break
    }
    sales += dummyAccountDailySales(day, today)
  }
  cache = { today, rows: rows.reverse() }
  return cache.rows
}

export function buildSettlementCalendar(month: string): SettlementCalendar {
  const all = dummyDeposits()
  const days = all.filter((row) => monthOf(row.date) === month).map((row) => ({ ...row, count: 1 }))
  const sum = (status: SettlementStatus) =>
    days.reduce((total, day) => total + (day.status === status ? day.amount : 0), 0)
  return {
    month,
    totals: { settled: sum('settled'), scheduled: sum('scheduled') },
    // 전체 목록이 최근순이라 뒤집어 날짜순으로 준다.
    days: days.reverse(),
    scheduledUntil: all.find((row) => row.status === 'scheduled')?.date,
  }
}
