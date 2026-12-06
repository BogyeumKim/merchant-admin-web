import { dummyMerchantIdsInScope } from '@/entities/merchant'
import { addMonths, todayKey } from '@/shared/lib/date'

import type { DepositTrendParams } from './deposit-trend-api'
import { dummySettlementRows } from './settlement-dummy'

/**
 * 월별 입금 추이 더미. 서버 API가 생기면 이 파일을 지운다.
 * 정산 더미의 입금 행(공용 일별 매출 더미 → 일정산 D+1 영업일, 월요일은 금~일 매출)을 입금일의 달로 모은다:
 * 정산 내역·달력·입금 리포트와 같은 돈이다. 입금된 행(`paid`)만 더한다(보류 중인 정산은 아직 들어오지 않았다).
 * 끝난 달(지난달까지)만 `months`개, 오래된 달부터.
 */
export function buildDepositTrend({ months, scope }: DepositTrendParams) {
  const merchantIds = dummyMerchantIdsInScope(scope)
  const thisMonth = todayKey().slice(0, 7)
  const keys = Array.from({ length: months }, (_, index) => addMonths(`${thisMonth}-01`, index - months).slice(0, 7))
  const byMonth = new Map(keys.map((month) => [month, { month, depositAmount: 0, depositCount: 0 }]))
  for (const row of dummySettlementRows()) {
    if (row.status !== 'paid' || (merchantIds !== null && !merchantIds.has(row.merchantId))) continue
    const entry = byMonth.get(row.depositDate.slice(0, 7))
    if (!entry) continue
    entry.depositAmount += row.amount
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
