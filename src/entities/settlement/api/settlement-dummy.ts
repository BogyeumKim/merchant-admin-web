import { ApiError, createSeededRandom, paginateDummy, type CursorPageParams, type SeededRandom } from '@/shared/api'
import { addDays, todayKey } from '@/shared/lib/date'

import type {
  DepositAccount,
  DepositReportParams,
  HoldReason,
  PaymentMethod,
  SettlementDetail,
  SettlementFilters,
  VatAmount,
  VatMethod,
  VatReportParams,
} from './settlement-api'

/**
 * 정산 더미 생성기. 서버 API가 생기면 이 파일을 지운다.
 * 일정산 D+2(평일 입금, 주말 매출은 월요일 입금에 합침)를 가정하고 오늘 기준 약 7개월 전부터 일주일 뒤까지 만든다.
 * 값은 모두 가짜다(샘플은행, 샘플카드 A …).
 */

const SEED = 20261129
const DAYS_BACK = 220
const DAYS_AHEAD = 7
const FEE_RATE = 0.021
const AVERAGE_TICKET = 23_000

export const DUMMY_ACCOUNT: DepositAccount = { bankName: '샘플은행', last4: '1234' }
const CARD_ISSUERS = ['샘플카드 A', '샘플카드 B', '샘플카드 C', '샘플카드 D'] as const

const isWeekend = (key: string) => {
  const day = new Date(`${key}T00:00:00Z`).getUTCDay()
  return day === 0 || day === 6
}

const round10 = (value: number) => Math.round(value / 10) * 10

/** `total`을 비율대로 나누고 마지막 몫에 나머지를 몰아 합이 정확히 맞게 한다. */
function split(total: number, weights: readonly number[]): number[] {
  const sum = weights.reduce((acc, weight) => acc + weight, 0)
  const parts = weights.map((weight) => round10((total * weight) / sum))
  const last = parts.length - 1
  parts[last] = total - parts.slice(0, last).reduce((acc, part) => acc + part, 0)
  return parts
}

function buildDetail(
  rand: SeededRandom,
  id: string,
  depositDate: string,
  salesFrom: string,
  salesTo: string,
  today: string,
): SettlementDetail {
  let grossSales = 0
  for (let day = salesFrom; day <= salesTo; day = addDays(day, 1)) {
    grossSales += round10(rand.int(isWeekend(day) ? 200_000 : 450_000, isWeekend(day) ? 1_400_000 : 2_600_000))
  }
  const cancelAmount = rand.chance(0.45) ? round10(grossSales * (0.01 + rand.next() * 0.05)) : 0
  const net = grossSales - cancelAmount
  const fee = Math.round(net * FEE_RATE)
  const feeVat = Math.round(fee * 0.1)
  // 상계: 이전 정산 뒤에 들어온 취소를 이번 입금에서 뺀다. 가끔만 생긴다.
  const adjustment = rand.chance(0.12) ? -rand.int(1, 9) * 5_000 : 0
  const transactionCount = Math.max(1, Math.round(grossSales / AVERAGE_TICKET))

  const methodShares = [70 + rand.int(0, 15), 10 + rand.int(0, 10), 3 + rand.int(0, 5)]
  const methodAmounts = split(grossSales, methodShares)
  const methodCounts = split(transactionCount, methodShares).map((count) => Math.max(0, count))
  const byMethod = (['card', 'easyPay', 'transfer'] as const satisfies readonly PaymentMethod[]).map((method, i) => ({
    method,
    amount: methodAmounts[i] ?? 0,
    count: methodCounts[i] ?? 0,
  }))

  const cardAmount = byMethod[0]?.amount ?? 0
  const cardCount = byMethod[0]?.count ?? 0
  const issuerShares = CARD_ISSUERS.map(() => rand.int(10, 40))
  const issuerAmounts = split(cardAmount, issuerShares)
  const issuerCounts = split(cardCount, issuerShares).map((count) => Math.max(0, count))
  const byCardIssuer = CARD_ISSUERS.map((issuer, i) => ({
    issuer,
    amount: issuerAmounts[i] ?? 0,
    count: issuerCounts[i] ?? 0,
  })).sort((a, b) => b.amount - a.amount)

  return {
    id,
    depositDate,
    salesFrom,
    salesTo,
    amount: net - fee - feeVat + adjustment,
    status: depositDate >= today ? 'scheduled' : 'paid',
    holdReason: null,
    grossSales,
    cancelAmount,
    fee,
    feeVat,
    adjustment,
    transactionCount,
    byMethod,
    byCardIssuer,
    account: DUMMY_ACCOUNT,
  }
}

/** 보류 예시: 최근 지난 입금 하나(한도 초과). 보류 배너·상세 안내가 화면에 드러나게 고정한다. */
const HELD_INDEX_FROM_TODAY = 2
const HELD_REASON: HoldReason = 'limitExceeded'

let cache: { today: string; rows: SettlementDetail[] } | null = null

/** 입금일 내림차순 전체 목록. 날짜가 바뀌면 다시 만든다(오늘 기준 상태가 바뀌므로). */
function allSettlements(): SettlementDetail[] {
  const today = todayKey()
  if (cache?.today === today) return cache.rows

  const rand = createSeededRandom(SEED)
  const rows: SettlementDetail[] = []
  const start = addDays(today, -DAYS_BACK)
  let salesFrom = addDays(start, -2)
  for (let day = start; day <= addDays(today, DAYS_AHEAD); day = addDays(day, 1)) {
    if (isWeekend(day)) continue
    const salesTo = addDays(day, -2)
    if (salesTo < salesFrom) continue
    rows.push(buildDetail(rand, `stl-${day}`, day, salesFrom, salesTo, today))
    salesFrom = addDays(salesTo, 1)
  }
  rows.reverse()

  const past = rows.filter((row) => row.depositDate < today)
  const held = past[HELD_INDEX_FROM_TODAY]
  if (held) {
    held.status = 'held'
    held.holdReason = HELD_REASON
  }

  cache = { today, rows }
  return rows
}

const monthOf = (key: string) => key.slice(0, 7)

export function buildSettlementSummary() {
  const today = todayKey()
  const rows = allSettlements()
  const upcoming = rows
    .filter((row) => row.status === 'scheduled')
    .sort((a, b) => (a.depositDate < b.depositDate ? -1 : 1))
  const next = upcoming[0]
  const month = monthOf(today)
  return {
    nextDeposit: next ? { id: next.id, date: next.depositDate, amount: next.amount, account: next.account } : null,
    month,
    monthTotal: rows
      .filter((row) => row.status !== 'held' && monthOf(row.depositDate) === month)
      .reduce((acc, row) => acc + row.amount, 0),
    unpaidTotal: rows.filter((row) => row.status !== 'paid').reduce((acc, row) => acc + row.amount, 0),
    holds: rows
      .filter((row) => row.status === 'held')
      .map((row) => ({ id: row.id, depositDate: row.depositDate, amount: row.amount, reason: row.holdReason })),
  }
}

export function buildSettlementPage(filters: SettlementFilters, page: CursorPageParams) {
  const rows = allSettlements().filter((row) =>
    filters.basis === 'deposit'
      ? row.depositDate >= filters.from && row.depositDate <= filters.to
      : row.salesFrom <= filters.to && row.salesTo >= filters.from,
  )
  return paginateDummy(rows, page)
}

export function buildSettlementDetail(id: string) {
  const row = allSettlements().find((entry) => entry.id === id)
  if (!row) throw new ApiError({ status: 404, code: 'UNKNOWN' })
  return row
}

export function buildDepositReport({ month, kind }: DepositReportParams) {
  const rows = allSettlements().filter(
    (row) =>
      monthOf(row.depositDate) === month && (kind === 'completed' ? row.status === 'paid' : row.status !== 'paid'),
  )
  // 예정은 가까운 날짜순, 완료는 최근순.
  const ordered = kind === 'scheduled' ? [...rows].reverse() : rows
  const days = new Map<
    string,
    { date: string; amount: number; transactionCount: number; held: boolean; ids: string[] }
  >()
  for (const row of ordered) {
    const day = days.get(row.depositDate) ?? {
      date: row.depositDate,
      amount: 0,
      transactionCount: 0,
      held: false,
      ids: [],
    }
    day.amount += row.amount
    day.transactionCount += row.transactionCount
    day.held ||= row.status === 'held'
    day.ids.push(row.id)
    days.set(row.depositDate, day)
  }
  const list = [...days.values()].map(({ ids, ...day }) => ({
    ...day,
    settlementId: ids.length === 1 ? (ids[0] ?? null) : null,
  }))
  return { month, kind, total: list.reduce((acc, day) => acc + day.amount, 0), days: list }
}

// ---- 부가세 ----

function vatAmount(total: number): VatAmount {
  // 부가세 포함 금액을 공급가액과 부가세(10%)로 나눈다. 끝자리는 공급가액 쪽에서 버린다.
  const supply = Math.floor(total / 1.1)
  return { total, supply, vat: total - supply }
}

export function buildVatReport({ year, half }: VatReportParams) {
  const today = todayKey()
  const currentMonth = monthOf(today)
  const totals: Record<VatMethod, number> = { card: 0, cashReceipt: 0, other: 0 }
  const months: { month: string; total: number; supply: number; vat: number }[] = []

  for (let m = half === 1 ? 1 : 7; m <= (half === 1 ? 6 : 12); m += 1) {
    const month = `${year}-${String(m).padStart(2, '0')}`
    if (month > currentMonth) break
    // 달마다 시드를 고정해 연도·기간을 바꿔 다시 와도 같은 값이 나온다.
    const rand = createSeededRandom(year * 100 + m)
    // 이번 달은 오늘까지만 쌓인 것으로 줄인다.
    const ratio = month === currentMonth ? Number(today.slice(8, 10)) / 30 : 1
    const card = round10(rand.int(28_000_000, 46_000_000) * ratio)
    const cashReceipt = round10(rand.int(1_200_000, 3_800_000) * ratio)
    const other = round10(rand.int(2_000_000, 7_000_000) * ratio)
    totals.card += card
    totals.cashReceipt += cashReceipt
    totals.other += other
    months.push({ month, ...vatAmount(card + cashReceipt + other) })
  }

  const byMethod = (['card', 'cashReceipt', 'other'] as const).map((method) => ({
    method,
    ...vatAmount(totals[method]),
  }))
  // 합계는 수단별 공급가액·부가세를 더한 값(행 합과 맞게).
  const total = byMethod.reduce(
    (acc, row) => ({ total: acc.total + row.total, supply: acc.supply + row.supply, vat: acc.vat + row.vat }),
    { total: 0, supply: 0, vat: 0 },
  )
  return { year, half, byMethod, total, months }
}
