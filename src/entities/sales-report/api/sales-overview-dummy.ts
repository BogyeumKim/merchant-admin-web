import { dummyAccountDailySales } from '@/entities/merchant'
import { addDays, addMonths, todayKey } from '@/shared/lib/date'

/** `from`부터 `to`까지(양 끝 포함) 계정 매출 합. */
function salesBetween(from: string, to: string, today: string): number {
  let sum = 0
  for (let date = from; date <= to; date = addDays(date, 1)) sum += dummyAccountDailySales(date, today)
  return sum
}

/** 앱 밖 개발 브라우저 전용(운영은 서버 값). */
export function buildSalesOverview() {
  const today = todayKey()
  const lastMonthDay = addMonths(today, -1)
  return {
    monthSales: salesBetween(`${today.slice(0, 7)}-01`, today, today),
    lastMonthSalesToDate: salesBetween(`${lastMonthDay.slice(0, 7)}-01`, lastMonthDay, today),
    approvalCount: 38,
    cancellationCount: 2,
    weeklySales: Array.from({ length: 7 }, (_, index) => {
      const date = addDays(today, index - 6)
      return { date, amount: dummyAccountDailySales(date, today) }
    }),
  }
}
