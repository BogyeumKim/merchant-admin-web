import { addMonths, todayKey } from '@/shared/lib/date'

import type { DepositTrendParams } from './deposit-trend-api'
import { dummyDeposits, scopeShare } from './settlement-dummy'

/**
 * 월별 입금 추이 더미. 서버 API가 생기면 이 파일을 지운다.
 * 정산 더미의 입금을 입금일의 달로 모은다. 끝난 달(지난달까지)만 `months`개, 오래된 달부터.
 */
export function buildDepositTrend({ months, scope }: DepositTrendParams) {
  const share = scopeShare(scope)
  const thisMonth = todayKey().slice(0, 7)
  const keys = Array.from({ length: months }, (_, index) => addMonths(`${thisMonth}-01`, index - months).slice(0, 7))
  const byMonth = new Map(keys.map((month) => [month, { month, depositAmount: 0, depositCount: 0 }]))
  for (const row of dummyDeposits()) {
    const entry = byMonth.get(row.date.slice(0, 7))
    if (!entry || row.status !== 'settled') continue
    entry.depositAmount += Math.round(row.amount * share)
    entry.depositCount += 1
  }

  const list = [...byMonth.values()]
  const totalAmount = list.reduce((sum, entry) => sum + entry.depositAmount, 0)
  const last = list.at(-1)?.depositAmount ?? 0
  const previous = list.at(-2)?.depositAmount ?? 0
  return {
    months: list,
    summary: {
      totalAmount,
      averageAmount: Math.floor(totalAmount / months),
      previousChangeAmount: last - previous,
      ...(previous > 0 ? { previousChangeRate: last / previous - 1 } : {}),
    },
  }
}
