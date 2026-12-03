import { dummyMerchantIdsInScope, getDummyMerchants, type ScopeFilter } from '@/entities/merchant'
import {
  ApiError,
  createSeededRandom,
  paginateDummy,
  type CursorPageParams,
  type ListTotal,
  type SeededRandom,
} from '@/shared/api'
import { addDays, addMonths, todayKey } from '@/shared/lib/date'

import type { PayoutHoldStatus } from './payout-hold-api'
import type {
  DepositAccount,
  DepositReportParams,
  HoldReason,
  PaymentMethod,
  SettlementDetail,
  SettlementCalendarParams,
  SettlementFilters,
  VatAmount,
  VatMethod,
  VatReportParams,
} from './settlement-api'

/**
 * 정산 더미 생성기. 서버 API가 생기면 이 파일을 지운다.
 * 일정산 D+2(평일 입금, 주말 매출은 월요일 입금에 합침)를 가정하고 오늘 기준 약 7개월 전부터 일주일 뒤까지 만든다.
 * 가맹점마다 입금이 따로 생긴다(가맹점 구성은 개발 계정 시나리오 `?devScenario=`를 따른다).
 * 값은 모두 가짜다(테스트상점, 샘플은행, 샘플카드 A …).
 * 크기는 앱 홈·매출 리포트 더미와 맞춘다: 계정 전체 하루 매출(평일 80만~140만, 주말 45만~95만)을 가맹점 수로 나눠
 * 한 달 입금이 수천만 원(매출 - 수수료)이 되게 한다. 시나리오(가맹점 수)가 달라도 계정 합계는 같은 크기다.
 */

const SEED = 20261129
const DAYS_BACK = 220
const DAYS_AHEAD = 7
const FEE_RATE = 0.021
const AVERAGE_TICKET = 23_000
/** 계정 전체 하루 매출 범위(원). */
const ACCOUNT_DAILY_SALES = { weekday: [800_000, 1_400_000], weekend: [450_000, 950_000] } as const
/** 입금을 만들 가맹점 수 상한(대리점 1,284곳을 모두 만들면 첫 응답이 멈춘다). 거래 더미와 같은 값. */
const MAX_SETTLEMENT_MERCHANTS = 30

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
  merchantCount: number,
  id: string,
  merchant: { id: string; name: string },
  depositDate: string,
  salesFrom: string,
  salesTo: string,
  today: string,
): SettlementDetail {
  let grossSales = 0
  for (let day = salesFrom; day <= salesTo; day = addDays(day, 1)) {
    const [min, max] = ACCOUNT_DAILY_SALES[isWeekend(day) ? 'weekend' : 'weekday']
    grossSales += round10(rand.int(min, max) / merchantCount)
  }
  const cancelAmount = rand.chance(0.45) ? round10(grossSales * (0.01 + rand.next() * 0.05)) : 0
  const net = grossSales - cancelAmount
  const fee = Math.round(net * FEE_RATE)
  const feeVat = Math.round(fee * 0.1)
  // 상계: 이전 정산 뒤에 들어온 취소를 이번 입금에서 뺀다. 가끔만 생긴다.
  // 입금액보다 커지지 않게 매출의 1~5%로 둔다.
  const adjustment = rand.chance(0.12) ? -round10((net * rand.int(1, 5)) / 100) : 0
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
    merchantId: merchant.id,
    merchantName: merchant.name,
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

/**
 * 미입금·지급보류 예시(가맹점 순번, 그 가맹점의 지난 입금 중 최근부터 몇 번째, 사유, 상태, 해제일).
 * 첫 가맹점에도 두 건을 둬서 1곳 계정·한 가맹점을 골랐을 때도 보류 배너와 내역 화면이 비지 않게 한다.
 * 지금 보류 중(held)은 한 건만 둔다(앱 홈 더미의 "지급 보류 1건"과 맞춤). 미입금·해제 건은 따로 남긴다.
 * - held·unpaid: 정산 상태를 보류로 바꾼다(보류 배너·정산 상세에 같은 사유가 보인다).
 * - released: 풀려서 들어온 건. 정산 상태는 입금완료 그대로다.
 * 해제일: `ahead`는 오늘 기준 다음 달 3일(월 정산 한도 갱신 뒤), `after`는 원래 입금일 n일 뒤, `null`은 미정.
 */
type HoldRelease = { type: 'ahead' } | { type: 'after'; days: number } | null
type HoldPlan = {
  merchantIndex: number
  nth: number
  reason: HoldReason
  status: PayoutHoldStatus
  release: HoldRelease
}
const HOLD_PLANS: readonly HoldPlan[] = [
  { merchantIndex: 0, nth: 2, reason: 'limitExceeded', status: 'held', release: { type: 'ahead' } },
  { merchantIndex: 0, nth: 25, reason: 'insuranceExpired', status: 'released', release: { type: 'after', days: 9 } },
  { merchantIndex: 1, nth: 4, reason: 'garnishment', status: 'released', release: { type: 'after', days: 5 } },
  { merchantIndex: 2, nth: 1, reason: 'accountError', status: 'unpaid', release: null },
  { merchantIndex: 3, nth: 40, reason: 'cardReviewPending', status: 'released', release: { type: 'after', days: 6 } },
  { merchantIndex: 1, nth: 58, reason: 'accountError', status: 'released', release: { type: 'after', days: 3 } },
]

/** 미입금·지급보류 한 건(정산 행 + 계획). 내역 API 더미(`payout-hold-dummy.ts`)가 쓴다. */
export type DummyPayoutHold = {
  settlement: SettlementDetail
  reason: HoldReason
  status: PayoutHoldStatus
  releaseDate: string | null
}

let cache: { today: string; rows: SettlementDetail[]; holds: DummyPayoutHold[] } | null = null

function releaseDateOf(release: HoldRelease, depositDate: string, today: string): string | null {
  if (release === null) return null
  let date =
    release.type === 'after' ? addDays(depositDate, release.days) : addDays(addMonths(`${today.slice(0, 7)}-01`, 1), 2)
  // 입금은 평일에만 된다(주말이면 월요일로).
  while (isWeekend(date)) date = addDays(date, 1)
  return date
}

/**
 * 입금일 내림차순 전체 목록(같은 날은 가맹점 순). 날짜가 바뀌면 다시 만든다(오늘 기준 상태가 바뀌므로).
 * id에는 MID를 넣지 않고 가맹점 순번만 쓴다(id가 상세 주소에 들어가므로).
 */
function build(): { rows: SettlementDetail[]; holds: DummyPayoutHold[] } {
  const today = todayKey()
  if (cache?.today === today) return cache

  const rand = createSeededRandom(SEED)
  const merchants = getDummyMerchants().slice(0, MAX_SETTLEMENT_MERCHANTS)
  const days: SettlementDetail[][] = []
  const start = addDays(today, -DAYS_BACK)
  let salesFrom = addDays(start, -2)
  for (let day = start; day <= addDays(today, DAYS_AHEAD); day = addDays(day, 1)) {
    if (isWeekend(day)) continue
    const salesTo = addDays(day, -2)
    if (salesTo < salesFrom) continue
    days.push(
      merchants.map((merchant, index) =>
        buildDetail(
          rand,
          merchants.length,
          `stl-${day}-${String(index + 1).padStart(2, '0')}`,
          merchant,
          day,
          salesFrom,
          salesTo,
          today,
        ),
      ),
    )
    salesFrom = addDays(salesTo, 1)
  }
  const rows = days.reverse().flat()

  const holds: DummyPayoutHold[] = []
  for (const plan of HOLD_PLANS) {
    const merchantId = merchants[plan.merchantIndex]?.id
    const settlement = rows.filter((row) => row.depositDate < today && row.merchantId === merchantId)[plan.nth]
    if (!settlement) continue
    if (plan.status !== 'released') {
      settlement.status = 'held'
      settlement.holdReason = plan.reason
    }
    holds.push({
      settlement,
      reason: plan.reason,
      status: plan.status,
      releaseDate: releaseDateOf(plan.release, settlement.depositDate, today),
    })
  }
  // 원래 입금일 최근순(목록 정렬과 같게).
  holds.sort((a, b) => b.settlement.depositDate.localeCompare(a.settlement.depositDate))

  cache = { today, rows, holds }
  return cache
}

const allSettlements = () => build().rows

/** 미입금·지급보류 전체(원래 입금일 최근순). */
export const allPayoutHolds = () => build().holds

const monthOf = (key: string) => key.slice(0, 7)

export function buildSettlementHolds(scope: ScopeFilter | undefined) {
  const merchantIds = dummyMerchantIdsInScope(scope)
  return {
    holds: allSettlements()
      .filter((row) => row.status === 'held' && (merchantIds === null || merchantIds.has(row.merchantId)))
      .map((row) => ({
        id: row.id,
        merchantName: row.merchantName,
        depositDate: row.depositDate,
        amount: row.amount,
        reason: row.holdReason ?? 'limitExceeded',
      })),
  }
}

export function buildSettlementPage(filters: SettlementFilters, page: CursorPageParams) {
  const merchantIds = dummyMerchantIdsInScope(filters.scope)
  const rows = allSettlements().filter(
    (row) =>
      row.depositDate >= filters.from &&
      row.depositDate <= filters.to &&
      (merchantIds === null || merchantIds.has(row.merchantId)) &&
      (filters.status === undefined || row.status === filters.status) &&
      (filters.minAmount === undefined || row.amount >= filters.minAmount) &&
      (filters.maxAmount === undefined || row.amount <= filters.maxAmount),
  )
  const total: ListTotal = {
    count: rows.length,
    amount: rows.reduce((sum, row) => sum + row.amount, 0),
    canceledCount: 0,
  }
  return { ...paginateDummy(rows, page), total }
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

export function buildSettlementCalendar({ month, scope }: SettlementCalendarParams) {
  const merchantIds = dummyMerchantIdsInScope(scope)
  const totals = { paid: 0, scheduled: 0, held: 0 }
  const days = new Map<string, { date: string; paid: number; scheduled: number; held: number; count: number }>()
  for (const row of allSettlements()) {
    if (monthOf(row.depositDate) !== month) continue
    if (merchantIds !== null && !merchantIds.has(row.merchantId)) continue
    const day = days.get(row.depositDate) ?? { date: row.depositDate, paid: 0, scheduled: 0, held: 0, count: 0 }
    day[row.status] += row.amount
    day.count += 1
    totals[row.status] += row.amount
    days.set(row.depositDate, day)
  }
  // 전체 목록이 최근순이라 뒤집어 날짜순으로 준다.
  return { month, totals, days: [...days.values()].reverse() }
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
