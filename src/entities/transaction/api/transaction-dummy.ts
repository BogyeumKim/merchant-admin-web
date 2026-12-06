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
  dummyNowMs,
  dummySeed,
  matchesDummyQuery,
  paginateDummy,
  sortDummy,
  type CursorPageParams,
  type ListTotal,
  type SeededRandom,
} from '@/shared/api'
import { addDays, todayKey } from '@/shared/lib/date'

import {
  CANCEL_REJECT_REASONS,
  FAILURE_REASONS,
  type FailureReason,
  type PaymentMethod,
  type TransactionStatus,
} from '../model/codes'

import type { CancelRequest, CancelRequestFilters } from './cancel-request-api'
import type { FailedTransaction, FailedTransactionFilters } from './failed-transaction-api'
import type { Transaction, TransactionFilters } from './transaction-api'

/**
 * 거래 탭 더미 데이터. 서버가 생기면 이 파일을 지운다.
 * 값은 모두 가짜다: 상점명 "테스트 가맹점 n호점", 상품명 "샘플 상품 A", 카드사 "샘플카드 A",
 * 카드번호 앞자리는 실제 발급사 번호(BIN)로 쓰이지 않는 9999로 시작한다.
 * 첫 호출 때 오늘 기준 100일 치를 한 번 만들고 그 뒤로는 같은 목록을 자른다(커서가 겹치거나 빠지지 않게. 날짜가 바뀌면 다시 만든다).
 * 난수는 날짜마다 시드를 따로 정해 같은 날의 거래는 "오늘"이 언제든 같다.
 * 날짜마다 계정 전체 합계(승인 - 취소)는 공용 매출 더미(`dummyAccountDailySales`, 앱 홈·매출 리포트와 같은 값)와 정확히 같다:
 * 건수와 상태를 먼저 정하고 그날 합계를 건마다 나눈다. 오늘은 앱 홈과 같이 승인 38건 1,250,000원(취소 없음)이고,
 * 시각은 0시부터 더미의 "지금"(`dummyNowMs`, 오늘 9시)까지 고루 놓는다: 실제 지금 시각을 쓰면 여는 시각마다 값이 달라진다.
 */

const SEED = 20261129
const DAYS = 100
/** 오늘 승인 건수(앱 홈 더미와 같음). */
const TODAY_COUNT = 38
const AVERAGE_TICKET = 33_000

/** 가맹점 구성은 가맹점 더미(개발 계정 시나리오 `?devScenario=`)를 따른다: 단말기 시나리오면 1곳, 그룹이면 22곳. */
const dummyMerchants = () => getDummyMerchants()

/**
 * 거래를 만들 가맹점 수 상한. 대리점 시나리오(1,284곳)를 모두 100일 치로 만들면 수십만 건이라 첫 응답이 멈춘다.
 * 상한 밖 가맹점은 거래가 없는 가맹점으로 보인다(더미 한정).
 */
const MAX_TRANSACTION_MERCHANTS = 30

const PRODUCTS = ['샘플 상품 A', '샘플 상품 B', '샘플 상품 C', '샘플 상품 D']
const CARD_ISSUERS = ['샘플카드 A', '샘플카드 B', '샘플카드 C', '샘플카드 D']
const EASY_PAY_ISSUERS = ['샘플페이 A', '샘플페이 B']
const METHODS: PaymentMethod[] = [
  'creditCard',
  'creditCard',
  'creditCard',
  'checkCard',
  'checkCard',
  'easyPay',
  'keyIn',
]
const INSTALLMENTS = [0, 0, 0, 0, 0, 0, 2, 3, 6]

/** 응답 코드는 형식만 흉내 낸 가짜 값이다. */
const RESPONSE_CODE: Record<FailureReason, string> = {
  insufficientBalance: 'T051',
  limitExceeded: 'T061',
  expiredCard: 'T054',
  wrongCardInfo: 'T014',
  suspendedCard: 'T043',
  installmentNotAllowed: 'T057',
  issuerUnavailable: 'T091',
  declined: 'T005',
}

type Store = {
  transactions: Transaction[]
  failed: FailedTransaction[]
  cancelRequests: CancelRequest[]
}

let store: { today: string; data: Store } | null = null

const minutes = (iso: string, delta: number) => new Date(new Date(iso).getTime() + delta * 60_000).toISOString()
const earlier = (a: string, b: string) => (new Date(a).getTime() <= new Date(b).getTime() ? a : b)
const pad = (value: number) => String(value).padStart(2, '0')

const round100 = (value: number) => Math.max(100, Math.round(value / 100) * 100)
const pad3 = (value: number) => String(value).padStart(3, '0')

/** 오늘 거래 시각: 0시부터 더미의 "지금"(오늘 9시)까지 고루. */
function timeToday(today: string, random: SeededRandom): string {
  const start = new Date(dayStartIso(today)).getTime()
  return new Date(start + Math.floor(random.next() * (dummyNowMs(today) - start))).toISOString()
}

function timeOn(dateKey: string, random: SeededRandom): string {
  const hour = random.int(9, 22)
  return new Date(`${dateKey}T${pad(hour)}:${pad(random.int(0, 59))}:${pad(random.int(0, 59))}+09:00`).toISOString()
}

function cardFields(random: SeededRandom, method: PaymentMethod) {
  const issuer = method === 'easyPay' ? random.pick(EASY_PAY_ISSUERS) : random.pick(CARD_ISSUERS)
  const maskedCardNumber = method === 'easyPay' ? null : `9999-${random.int(10, 99)}**-****-${random.int(1000, 9999)}`
  const installmentMonths = method === 'creditCard' || method === 'keyIn' ? random.pick(INSTALLMENTS) : 0
  return { issuer, maskedCardNumber, installmentMonths }
}

function buildStore(today: string): Store {
  const nowIso = new Date(dummyNowMs(today)).toISOString()
  const transactions: Transaction[] = []
  const failed: FailedTransaction[] = []
  // 가맹점 수와 상관없이 앞 30곳만 쓴다(대리점 1,284곳을 날마다 다시 복사하지 않게 한 번만 자른다).
  const merchants = dummyMerchants().slice(0, MAX_TRANSACTION_MERCHANTS)

  for (let day = 0; day < DAYS; day += 1) {
    const dateKey = addDays(today, -day)
    const random = createSeededRandom(dummySeed(SEED, dateKey))
    const target = dummyAccountDailySales(dateKey, today)
    const count =
      day === 0 ? TODAY_COUNT : Math.max(1, Math.round((target / AVERAGE_TICKET) * (0.9 + 0.2 * random.next())))
    const statuses = Array.from({ length: count }, (): TransactionStatus => {
      if (day === 0) return 'approved'
      const roll = random.next()
      return roll < 0.08 ? 'canceled' : roll < 0.12 ? 'partiallyCanceled' : 'approved'
    })
    // 소액이 많고 고액이 드문 모양. 부분취소는 40%가 취소돼 60%만 남는다.
    const weights = statuses.map(() => 0.3 + 3 * random.next() ** 2)
    const kept = splitDummyAmount(
      target,
      statuses.map((status, index) =>
        status === 'approved'
          ? (weights[index] ?? 0)
          : status === 'partiallyCanceled'
            ? (weights[index] ?? 0) * 0.6
            : 0,
      ),
    )
    const meanWeight = weights.reduce((acc, weight) => acc + weight, 0) / count
    statuses.forEach((status, index) => {
      const merchant = random.pick(merchants)
      const approvedAt = day === 0 ? timeToday(today, random) : timeOn(dateKey, random)
      const method = random.pick(METHODS)
      const card = cardFields(random, method)
      const net = kept[index] ?? 0
      const amount =
        status === 'approved'
          ? net
          : status === 'partiallyCanceled'
            ? round100(net / 0.6)
            : round100((target * (weights[index] ?? 0)) / meanWeight / count)
      const supplyAmount = Math.round(amount / 1.1)
      transactions.push({
        id: `TX${dateKey.replaceAll('-', '')}${pad3(index)}`,
        merchantId: merchant.id,
        merchantName: merchant.name,
        approvedAt,
        approvalNumber: String(random.int(10_000_000, 99_999_999)),
        method,
        ...card,
        productName: random.pick(PRODUCTS),
        amount,
        supplyAmount,
        vatAmount: amount - supplyAmount,
        status,
        canceledAt: status === 'approved' ? null : earlier(minutes(approvedAt, random.int(5, 900)), nowIso),
        canceledAmount: amount - net,
      })
    })

    for (const merchant of merchants) {
      const failedCount = random.chance(0.45) ? random.int(1, 2) : 0
      for (let index = 0; index < failedCount; index += 1) {
        const attemptedAt = timeOn(dateKey, random)
        const method = random.pick(METHODS)
        const reason = random.pick(FAILURE_REASONS)
        const item: FailedTransaction = {
          id: `FL${dateKey.replaceAll('-', '')}${merchant.id.slice(-4)}${pad(index)}`,
          merchantId: merchant.id,
          merchantName: merchant.name,
          attemptedAt,
          method,
          ...cardFields(random, method),
          productName: random.pick(PRODUCTS),
          amount: random.int(10, 3000) * 100,
          reason,
          responseCode: RESPONSE_CODE[reason],
        }
        if (attemptedAt <= nowIso) failed.push(item)
      }
    }
  }

  const byTimeDesc =
    <T>(time: (item: T) => string) =>
    (a: T, b: T) =>
      time(b).localeCompare(time(a))
  transactions.sort(byTimeDesc((item) => item.approvedAt))
  failed.sort(byTimeDesc((item) => item.attemptedAt))

  // 취소 요청은 거래에서 만든다: 취소된 거래 → 취소 완료, 승인 상태 일부 → 요청됨·처리 중(최근)·거절.
  const cancelRequests: CancelRequest[] = []
  const random = createSeededRandom(dummySeed(SEED, today, 'cancel'))
  const recentFrom = dayStartIso(addDays(today, -2))
  for (const tx of transactions) {
    const base = {
      merchantId: tx.merchantId,
      merchantName: tx.merchantName,
      transactionId: tx.id,
      transactionApprovedAt: tx.approvedAt,
      method: tx.method,
      issuer: tx.issuer,
      originalAmount: tx.amount,
    }
    if (tx.canceledAt !== null) {
      const requestedAt = minutes(tx.canceledAt, -random.int(1, 4))
      cancelRequests.push({
        ...base,
        id: `CR${tx.id.slice(2)}`,
        requestedAt: requestedAt < tx.approvedAt ? tx.approvedAt : requestedAt,
        status: 'completed',
        processedAt: tx.canceledAt,
        rejectReason: null,
        cancelAmount: tx.canceledAmount,
      })
      continue
    }
    if (!random.chance(0.05)) continue
    const requestedAt = earlier(minutes(tx.approvedAt, random.int(10, 600)), nowIso)
    const recent = tx.approvedAt >= recentFrom
    const status = recent ? random.pick(['requested', 'processing', 'rejected'] as const) : 'rejected'
    const cancelAmount = random.chance(0.3) ? Math.round((tx.amount * 0.5) / 100) * 100 : tx.amount
    cancelRequests.push({
      ...base,
      id: `CR${tx.id.slice(2)}`,
      requestedAt,
      status,
      processedAt: status === 'rejected' ? earlier(minutes(requestedAt, random.int(30, 600)), nowIso) : null,
      rejectReason: status === 'rejected' ? random.pick(CANCEL_REJECT_REASONS) : null,
      cancelAmount,
    })
  }
  cancelRequests.sort(byTimeDesc((item) => item.requestedAt))

  return { transactions, failed, cancelRequests }
}

function getStore(): Store {
  const today = todayKey()
  if (store?.today !== today) store = { today, data: buildStore(today) }
  return store.data
}

/** 승인 시각 최신순 전체 거래. 알림 더미(`entities/notification`)가 실제 있는 거래를 가리키게 쓴다. */
export const dummyTransactionRows = (): readonly Transaction[] => getStore().transactions

/**
 * 한국 날짜 키의 0시(ISO, UTC 표기). 더미 시각은 모두 `toISOString()` 형식이라 문자열 비교로 기간을 거른다
 * (행마다 Intl로 날짜 키를 만들지 않게: 대리점 시나리오에서 요청마다 수천 번 부르던 비용).
 */
const dayStartIso = (key: string) => new Date(`${key}T00:00:00+09:00`).toISOString()

/** 양 끝 포함 기간 → [시작 0시, 끝 다음 날 0시) 비교 함수. */
function rangeTest({ from, to }: { from: string; to: string }) {
  const start = dayStartIso(from)
  const end = dayStartIso(addDays(to, 1))
  return (iso: string) => iso >= start && iso < end
}

type CommonFilters = { from: string; to: string; scope?: ScopeFilter; minAmount?: number; maxAmount?: number }

/** 기간·범위·금액 조건(세 목록 공통). 범위 안 가맹점 id는 한 번만 구한다. */
function commonFilter(filters: CommonFilters) {
  const merchantIds = dummyMerchantIdsInScope(filters.scope)
  const inRange = rangeTest(filters)
  return (time: string, merchantId: string, amount: number) =>
    inRange(time) &&
    (merchantIds === null || merchantIds.has(merchantId)) &&
    (filters.minAmount === undefined || amount >= filters.minAmount) &&
    (filters.maxAmount === undefined || amount <= filters.maxAmount)
}

/** 합계가 뜻이 없는 목록(실패·취소 요청)의 요약: 건수와 금액 합. */
const plainTotal = <T>(rows: readonly T[], amount: (item: T) => number): ListTotal => ({
  count: rows.length,
  amount: rows.reduce((sum, item) => sum + amount(item), 0),
  canceledCount: 0,
})

/** 검색용 카드 끝 4자리("1234"). 마스킹 번호 전체로 찾으면 "****"가 모든 거래에 맞는다. */
const cardLast4 = ({ maskedCardNumber }: { maskedCardNumber: string | null }) => maskedCardNumber?.slice(-4) ?? null

const notFound = () => new ApiError({ status: 404, code: 'UNKNOWN' })

/** 합계는 원거래 승인일 기준: 승인 금액 - 취소 금액(부분취소는 취소된 만큼만 뺀다). */
export function buildTransactionPage(filters: TransactionFilters, page: CursorPageParams) {
  const common = commonFilter(filters)
  const rows = getStore().transactions.filter(
    (tx) =>
      common(tx.approvedAt, tx.merchantId, tx.amount) &&
      (filters.method === undefined || tx.method === filters.method) &&
      (filters.status === undefined || (filters.status === 'approved') === (tx.status === 'approved')) &&
      matchesDummyQuery(filters.query, [tx.merchantName, tx.approvalNumber, tx.issuer, tx.productName, cardLast4(tx)]),
  )
  const total: ListTotal = {
    count: rows.length,
    amount: rows.reduce((sum, tx) => sum + tx.amount - tx.canceledAmount, 0),
    canceledCount: rows.filter((tx) => tx.canceledAmount > 0).length,
  }
  return { ...paginateDummy(sortDummy(rows, filters.sort), page), total }
}

export function buildTransaction(id: string): Transaction {
  const found = getStore().transactions.find((tx) => tx.id === id)
  if (!found) throw notFound()
  return found
}

export function buildFailedTransactionPage(filters: FailedTransactionFilters, page: CursorPageParams) {
  const common = commonFilter(filters)
  const rows = getStore().failed.filter(
    (item) =>
      common(item.attemptedAt, item.merchantId, item.amount) &&
      (filters.method === undefined || item.method === filters.method) &&
      (filters.reason === undefined || item.reason === filters.reason) &&
      matchesDummyQuery(filters.query, [
        item.merchantName,
        item.responseCode,
        item.issuer,
        item.productName,
        cardLast4(item),
      ]),
  )
  return { ...paginateDummy(sortDummy(rows, filters.sort), page), total: plainTotal(rows, (item) => item.amount) }
}

export function buildFailedTransaction(id: string): FailedTransaction {
  const found = getStore().failed.find((item) => item.id === id)
  if (!found) throw notFound()
  return found
}

export function buildCancelRequestPage(filters: CancelRequestFilters, page: CursorPageParams) {
  const common = commonFilter(filters)
  const rows = getStore().cancelRequests.filter(
    (item) =>
      common(item.requestedAt, item.merchantId, item.cancelAmount) &&
      (filters.status === undefined || item.status === filters.status) &&
      (filters.method === undefined || item.method === filters.method) &&
      matchesDummyQuery(filters.query, [item.merchantName, item.issuer, item.transactionId]),
  )
  return { ...paginateDummy(sortDummy(rows, filters.sort), page), total: plainTotal(rows, (item) => item.cancelAmount) }
}

export function buildCancelRequest(id: string): CancelRequest {
  const found = getStore().cancelRequests.find((item) => item.id === id)
  if (!found) throw notFound()
  return found
}
