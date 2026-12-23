import {
  dummyAccountDailySales,
  dummyMerchantIdsInScope,
  getDummyMerchants,
  splitDummyAmount,
  type ScopeFilter,
} from '@/entities/merchant'
import { createSeededRandom } from '@/shared/api'
import { addDays, todayKey } from '@/shared/lib/date'

import type { SettlementCalendar, SettlementStatus, VatAmount, VatMethod, VatReportParams } from './settlement-api'

/**
 * 정산 더미: 앱 밖 개발 브라우저의 정산 탭 달력, 월별 입금 추이·부가세(서버 계약 전), 가짜 알림이 쓴다.
 * 일정산 D+1 영업일을 가정한다: 영업일의 입금은 직전 영업일 매출이고, 월요일 입금은 금·토·일 매출을 합친다.
 */

const SEED = 20261129
const DAYS_BACK = 400
/** 수수료 + 수수료 부가세가 매출에서 차지하는 몫. */
const DEDUCTION_RATE = 0.021 * 1.1
/** 몫을 나눌 가맹점 수 상한. */
const MAX_SETTLEMENT_MERCHANTS = 30

const isWeekend = (key: string) => {
  const day = new Date(`${key}T00:00:00Z`).getUTCDay()
  return day === 0 || day === 6
}

const round10 = (value: number) => Math.round(value / 10) * 10
const monthOf = (key: string) => key.slice(0, 7)

/** 범위 안 가맹점이 계정 매출에서 차지하는 몫(0~1). 범위가 없으면 1. */
export function scopeShare(scope: ScopeFilter | undefined): number {
  const ids = dummyMerchantIdsInScope(scope)
  if (ids === null) return 1
  const merchants = getDummyMerchants().slice(0, MAX_SETTLEMENT_MERCHANTS)
  const sizes = merchants.map((_, index) => 0.5 + createSeededRandom(SEED + index).next())
  const total = sizes.reduce((acc, size) => acc + size, 0)
  const inScope = merchants.reduce((acc, merchant, index) => acc + (ids.has(merchant.id) ? (sizes[index] ?? 0) : 0), 0)
  return total > 0 ? inScope / total : 0
}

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

// ---- 부가세 ----

function vatAmount(total: number): VatAmount {
  // 부가세 포함 금액을 공급가액(합계 ÷ 1.1)과 부가세(공급가액의 10%)로 나눈다. 끝자리는 공급가액 쪽에서 버린다.
  const supply = Math.floor(total / 1.1)
  return { total, supply, vat: total - supply }
}

const addVat = (a: VatAmount, b: VatAmount): VatAmount => ({
  total: a.total + b.total,
  supply: a.supply + b.supply,
  vat: a.vat + b.vat,
})
const ZERO_VAT: VatAmount = { total: 0, supply: 0, vat: 0 }
/** 화면에 보이는 수단 순서(API의 `VAT_METHODS`와 같다. 더미가 API 파일의 값을 import하면 서로 물려 타입만 가져온다). */
const VAT_METHOD_ORDER = ['card', 'cashReceipt', 'other'] as const satisfies readonly VatMethod[]

/**
 * 부가세 신고 자료. 달 매출은 매출 공용 더미(`dummyAccountDailySales`)의 그달 날짜별 매출 합이라 매출 리포트·거래 내역과
 * 같은 크기다(주 400~600만, 달 약 2,200만, 반기 약 1.3억). 이번 달은 오늘까지만 들어간다(오늘 뒤 매출은 0).
 * 결제수단 몫은 달마다 고정 시드로 조금씩 흔든다: 카드 84~90%, 현금영수증 3~6%, 나머지는 기타(계좌이체·간편결제).
 * 가맹점(mid)을 고르면 계정 매출에 그 가맹점 몫(`scopeShare`)을 곱한다(앞 30곳 밖 가맹점은 0이라 빈 자료).
 * 공급가액·부가세는 달 × 수단 칸마다 나눈 뒤 더한다: 그래야 월별 표의 합과 수단별 합, 전체 합계가 원 단위까지 같다.
 */
export function buildVatReport({ year, half, scope }: VatReportParams) {
  const today = todayKey()
  const share = scopeShare(scope)
  const currentMonth = monthOf(today)
  const byMethodSum: Record<VatMethod, VatAmount> = { card: ZERO_VAT, cashReceipt: ZERO_VAT, other: ZERO_VAT }
  const months: ({ month: string } & VatAmount)[] = []

  for (let m = half === 1 ? 1 : 7; m <= (half === 1 ? 6 : 12); m += 1) {
    const month = `${year}-${String(m).padStart(2, '0')}`
    if (month > currentMonth) break
    let sales = 0
    for (let day = `${month}-01`; monthOf(day) === month; day = addDays(day, 1)) {
      sales += dummyAccountDailySales(day, today)
    }
    // 가맹점 하나를 고르면 그 가맹점 몫만(정산 더미와 같은 규모 비율).
    sales = round10(sales * share)
    // 달마다 시드를 고정해 연도·기간을 바꿔 다시 와도 같은 값이 나온다.
    const rand = createSeededRandom(year * 100 + m)
    const card = 84 + rand.int(0, 6)
    const cashReceipt = 3 + rand.int(0, 3)
    const shares = splitDummyAmount(sales, [card, cashReceipt, 100 - card - cashReceipt], 10)
    let monthSum = ZERO_VAT
    VAT_METHOD_ORDER.forEach((method, index) => {
      const cell = vatAmount(shares[index] ?? 0)
      byMethodSum[method] = addVat(byMethodSum[method], cell)
      monthSum = addVat(monthSum, cell)
    })
    months.push({ month, ...monthSum })
  }

  const byMethod = VAT_METHOD_ORDER.map((method) => ({ method, ...byMethodSum[method] }))
  const total = byMethod.reduce<VatAmount>(addVat, ZERO_VAT)
  return { year, half, byMethod, total, months }
}
