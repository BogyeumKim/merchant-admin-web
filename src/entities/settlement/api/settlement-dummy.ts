import {
  dummyAccountDailySales,
  dummyMerchantIdsInScope,
  getDummyMerchants,
  splitDummyAmount,
  type ScopeFilter,
} from '@/entities/merchant'
import {
  ApiError,
  createSeededRandom,
  dummySeed,
  matchesDummyAny,
  paginateDummy,
  sortDummy,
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
 * 일정산 D+1 영업일을 가정한다: 영업일 D의 입금은 직전 영업일 매출이고, 월요일 입금은 금·토·일 매출을 합친다
 * (그래서 입금일 하루 전까지가 매출 기간 끝이다). 오늘 기준 약 13개월 전부터 오늘까지의 매출이 들어갈 입금일까지 만든다
 * (입금 리포트의 지난 12개월 추이가 모두 차게).
 * 가맹점마다 입금이 따로 생긴다(가맹점 구성은 개발 계정 시나리오 `?devScenario=`를 따른다).
 * 값은 모두 가짜다(테스트 가맹점 n호점, 샘플은행(코드 SAMPLE), 샘플카드 A …).
 * 입금일마다 계정 전체 입금액을 먼저 정하고(아래) 가맹점 몫으로 나눈 뒤, 각 정산 행의 매출·취소·수수료를 입금액에서 거꾸로
 * 만든다. 그래서 계정 합계는 시나리오(가맹점 수)와 상관없이 같고, 달력·입금 리포트의 날짜 합계가 정해 둔 값과 정확히 같다.
 * - 최근 입금일(오늘로부터 며칠 전)은 앱 홈 더미와 같은 값으로 고정한다(`HOME_ALIGNED_DEPOSITS`).
 * - 그 밖의 날은 매출 공용 더미(`dummyAccountDailySales`)의 매출 기간 합에서 수수료만큼 뺀 값이다.
 */

const SEED = 20261129
const DAYS_BACK = 400
const FEE_RATE = 0.021
/** 수수료 + 수수료 부가세가 매출에서 차지하는 몫(입금액 ≈ 매출 × (1 - 이 값)). */
const DEDUCTION_RATE = FEE_RATE * 1.1
const AVERAGE_TICKET = 33_000
/** 입금을 만들 가맹점 수 상한(대리점 1,284곳을 모두 만들면 첫 응답이 멈춘다). 거래 더미와 같은 값. */
const MAX_SETTLEMENT_MERCHANTS = 30

/**
 * 오늘로부터 며칠 전(0 = 오늘, 입금 예정) → 계정 전체 입금액. 금요일인 2026-12-04에 열면 앱 홈 더미와 같다:
 * 12/1 640,000 · 12/2 680,000 · 12/3 600,000 입금 완료, 오늘 12/4 1,110,000 입금 예정(12/3 매출 1,110,000),
 * 월요일 11/30은 11/27(금)~11/29(일) 매출을 합친 2,390,000(이번 주 합계 5,420,000).
 * 다른 날에 열어 그 칸이 주말이면 입금일이 아니라 건너뛴다.
 */
const HOME_ALIGNED_DEPOSITS: ReadonlyMap<number, number> = new Map([
  [-4, 2_390_000],
  [-3, 640_000],
  [-2, 680_000],
  [-1, 600_000],
  [0, 1_110_000],
])

/** 정산 계좌. 앱 홈 더미("샘플은행 ••0000", 영어 "Sample Bank")와 같은 계좌다. */
export const DUMMY_ACCOUNT: DepositAccount = { bankCode: 'SAMPLE', last4: '0000' }
const CARD_ISSUERS = ['샘플카드 A', '샘플카드 B', '샘플카드 C', '샘플카드 D'] as const

const isWeekend = (key: string) => {
  const day = new Date(`${key}T00:00:00Z`).getUTCDay()
  return day === 0 || day === 6
}

const round10 = (value: number) => Math.round(value / 10) * 10

/**
 * 건수(`count`)를 몫대로 나눈 뒤 금액(`amount`)은 건수가 1 이상인 칸에만 건수 비율로 나눈다(10원 단위, 끝수는 가장 큰 칸).
 * 건수 0인 칸은 금액도 0이다. 건수 합·금액 합은 넘긴 값과 정확히 같다(`splitDummyAmount`가 끝수를 맞춘다).
 */
function splitByCount<K extends string>(
  rand: SeededRandom,
  keys: readonly K[],
  shares: readonly number[],
  count: number,
  amount: number,
): { key: K; amount: number; count: number }[] {
  const counts = splitDummyAmount(count, shares, 1)
  const amounts = splitDummyAmount(
    amount,
    // 건당 금액이 칸마다 조금씩 다르게(0.85~1.15배) 흔든다.
    counts.map((value) => (value > 0 ? value * (0.85 + rand.next() * 0.3) : 0)),
    10,
  )
  return keys.map((key, i) => ({ key, count: counts[i] ?? 0, amount: amounts[i] ?? 0 }))
}

/**
 * 정산 한 건. 입금액(`amount`)을 먼저 받고 매출·취소·수수료·상계를 거꾸로 만들어 `amount`와 정확히 맞춘다
 * (입금 = 매출 - 취소 - 수수료 - 수수료 부가세 + 상계).
 */
function buildDetail(
  rand: SeededRandom,
  id: string,
  merchant: { id: string; name: string },
  depositDate: string,
  salesFrom: string,
  salesTo: string,
  today: string,
  amount: number,
): SettlementDetail {
  // 상계: 이전 정산 뒤에 들어온 취소를 이번 입금에서 뺀다. 가끔만 생기고 입금액의 1~5%로 둔다.
  const adjustment = rand.chance(0.12) ? -round10((amount * rand.int(1, 5)) / 100) : 0
  const estimatedNet = Math.round((amount - adjustment) / (1 - DEDUCTION_RATE))
  const fee = Math.round(estimatedNet * FEE_RATE)
  const feeVat = Math.round(fee * 0.1)
  // 반올림 차이는 매출 쪽에서 맞춰 입금액이 정확히 `amount`가 되게 한다.
  const net = amount - adjustment + fee + feeVat
  const cancelAmount = rand.chance(0.45) ? round10(net * (0.01 + rand.next() * 0.05)) : 0
  const grossSales = net + cancelAmount
  const transactionCount = Math.max(1, Math.round(grossSales / AVERAGE_TICKET))

  // 건수를 먼저 나누고 금액은 건수가 있는 칸에만 나눈다: "0건인데 금액이 있는" 줄이 생기지 않고,
  // 결제수단 건수 합 = 카드사 건수 합(카드) = 정산 건수(`transactionCount`)가 늘 맞는다.
  const byMethod = splitByCount(
    rand,
    ['card', 'easyPay', 'transfer'] as const satisfies readonly PaymentMethod[],
    [70 + rand.int(0, 15), 10 + rand.int(0, 10), 3 + rand.int(0, 5)],
    transactionCount,
    grossSales,
  ).map(({ key, amount, count }) => ({ method: key, amount, count }))

  const card = byMethod.find((row) => row.method === 'card') ?? { amount: 0, count: 0 }
  const byCardIssuer = splitByCount(
    rand,
    CARD_ISSUERS,
    CARD_ISSUERS.map(() => rand.int(10, 40)),
    card.count,
    card.amount,
  )
    .map(({ key, amount, count }) => ({ issuer: key, amount, count }))
    .sort((a, b) => b.amount - a.amount)

  return {
    id,
    merchantId: merchant.id,
    merchantName: merchant.name,
    depositDate,
    salesFrom,
    salesTo,
    amount,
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
 * 풀리지 않은 건(보류 중·미입금)은 보류 중 한 건뿐이다(앱 홈 더미의 할 일 "지급 보류 1건"과 맞춤). 나머지는 해제된 건이다.
 * 보류 중 건은 이번 주가 아닌 날(오늘 기준 최근 지난 입금 중 11번째, 금요일 기준 2주 전 목요일)에 둔다:
 * 이번 주 입금은 앱 홈과 같은 "입금 완료"로 보여야 한다.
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
  { merchantIndex: 0, nth: 10, reason: 'limitExceeded', status: 'held', release: { type: 'ahead' } },
  { merchantIndex: 0, nth: 25, reason: 'insuranceExpired', status: 'released', release: { type: 'after', days: 9 } },
  { merchantIndex: 1, nth: 4, reason: 'garnishment', status: 'released', release: { type: 'after', days: 5 } },
  { merchantIndex: 2, nth: 15, reason: 'accountError', status: 'released', release: { type: 'after', days: 4 } },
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

/** 입금을 만드는 가맹점(앞 30곳)과 그 규모. 부가세 더미도 같은 몫으로 가맹점 매출을 나눈다. */
const settlementMerchants = () => getDummyMerchants().slice(0, MAX_SETTLEMENT_MERCHANTS)
const merchantSize = (index: number) => 0.5 + createSeededRandom(SEED + index).next()

/** 범위 안 가맹점이 계정 매출에서 차지하는 몫(0~1, 정산 더미의 가맹점 규모 비율). 범위가 없으면 1. */
function scopeShare(scope: ScopeFilter | undefined): number {
  const ids = dummyMerchantIdsInScope(scope)
  if (ids === null) return 1
  const merchants = settlementMerchants()
  const sizes = merchants.map((_, index) => merchantSize(index))
  const total = sizes.reduce((acc, size) => acc + size, 0)
  const inScope = merchants.reduce((acc, merchant, index) => acc + (ids.has(merchant.id) ? (sizes[index] ?? 0) : 0), 0)
  return total > 0 ? inScope / total : 0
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

/** 입금일의 계정 전체 입금액: 최근 입금일은 앱 홈과 같은 고정값, 그 밖은 매출 기간 합에서 수수료를 뺀 값. */
function accountDepositOn(depositDate: string, salesFrom: string, salesTo: string, today: string): number {
  const offset = Math.round((Date.parse(depositDate) - Date.parse(today)) / 86_400_000)
  const fixed = HOME_ALIGNED_DEPOSITS.get(offset)
  if (fixed !== undefined) return fixed
  let sales = 0
  for (let day = salesFrom; day <= salesTo; day = addDays(day, 1)) sales += dummyAccountDailySales(day, today)
  return round10(sales * (1 - DEDUCTION_RATE))
}

/**
 * 입금일 내림차순 전체 목록(같은 날은 가맹점 순). 날짜가 바뀌면 다시 만든다(오늘 기준 상태가 바뀌므로).
 * id에는 MID를 넣지 않고 가맹점 순번만 쓴다(id가 상세 주소에 들어가므로).
 */
function build(): { rows: SettlementDetail[]; holds: DummyPayoutHold[] } {
  const today = todayKey()
  if (cache?.today === today) return cache

  const merchants = settlementMerchants()
  // 가맹점마다 규모(0.5~1.5배)를 정해 두고 입금일마다 조금씩 흔든다.
  const merchantSizes = merchants.map((_, index) => merchantSize(index))
  const days: SettlementDetail[][] = []
  const start = addDays(today, -DAYS_BACK)
  let salesFrom = addDays(start, -1)
  // 매출이 하루라도 있는 입금일까지 만든다(오늘 뒤 매출은 0이라 그 뒤 입금은 없다).
  for (let day = start; salesFrom <= today; day = addDays(day, 1)) {
    if (isWeekend(day)) continue
    // 입금일 전날까지의 매출(월요일이면 금요일부터 일요일까지)을 이번 입금에 담는다.
    const salesTo = addDays(day, -1)
    const amount = accountDepositOn(day, salesFrom, salesTo, today)
    // 난수는 입금일마다(몫), 입금일 × 가맹점마다(정산 행) 따로 시드를 정한다. 하나를 차례로 나눠 쓰면 "오늘"이나
    // 가맹점 수가 바뀔 때 뒤쪽 행이 모두 밀려 같은 날의 같은 정산이 열 때마다 다른 값이 된다.
    const dayRand = createSeededRandom(dummySeed(SEED, day))
    const shares = splitDummyAmount(
      amount,
      merchantSizes.map((size) => size * (0.8 + 0.4 * dayRand.next())),
      10,
    )
    days.push(
      merchants.map((merchant, index) =>
        buildDetail(
          createSeededRandom(dummySeed(SEED, day, merchant.id)),
          `stl-${day}-${String(index + 1).padStart(2, '0')}`,
          merchant,
          day,
          salesFrom,
          salesTo,
          today,
          shares[index] ?? 0,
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

/** 입금일 최근순 전체 정산 행. 월별 입금 추이 더미(`deposit-trend-dummy.ts`)가 같은 돈을 달로 모은다. */
export const dummySettlementRows = allSettlements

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
      matchesDummyAny(filters.statuses, row.status) &&
      (filters.minAmount === undefined || row.amount >= filters.minAmount) &&
      (filters.maxAmount === undefined || row.amount <= filters.maxAmount),
  )
  const total: ListTotal = {
    count: rows.length,
    amount: rows.reduce((sum, row) => sum + row.amount, 0),
    canceledCount: 0,
  }
  return { ...paginateDummy(sortDummy(rows, filters.sort), page), total }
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
  let scheduledUntil: string | null = null
  for (const row of allSettlements()) {
    if (merchantIds !== null && !merchantIds.has(row.merchantId)) continue
    // D+1 영업일: 오늘 매출은 다음 영업일 입금이라 이 값은 대개 내일~며칠 뒤(말일·금요일·연휴면 다음 달일 수 있다).
    if (row.status === 'scheduled' && (scheduledUntil === null || row.depositDate > scheduledUntil)) {
      scheduledUntil = row.depositDate
    }
    if (monthOf(row.depositDate) !== month) continue
    const day = days.get(row.depositDate) ?? { date: row.depositDate, paid: 0, scheduled: 0, held: 0, count: 0 }
    day[row.status] += row.amount
    day.count += 1
    totals[row.status] += row.amount
    days.set(row.depositDate, day)
  }
  // 전체 목록이 최근순이라 뒤집어 날짜순으로 준다.
  return { month, totals, days: [...days.values()].reverse(), scheduledUntil }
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
