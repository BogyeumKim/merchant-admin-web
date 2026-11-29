import { getDummyMerchants } from '@/entities/merchant'
import { ApiError, createSeededRandom, paginateDummy, type CursorPageParams, type SeededRandom } from '@/shared/api'
import { addDays, toDateKey, todayKey } from '@/shared/lib/date'

import {
  CANCEL_REJECT_REASONS,
  FAILURE_REASONS,
  type FailureReason,
  type PaymentMethod,
  type TransactionStatus,
} from '../model/codes'

import type { CancelRequest, CancelRequestFilters } from './cancel-request-api'
import type { FailedTransaction, FailedTransactionFilters } from './failed-transaction-api'
import type { Transaction, TransactionFilters, TransactionSummary } from './transaction-api'

/**
 * 거래 탭 더미 데이터. 서버가 생기면 이 파일을 지운다.
 * 값은 모두 가짜다: 상점명 "테스트상점 n호점", 상품명 "샘플 상품 A", 카드사 "샘플카드 A",
 * 카드번호 앞자리는 실제 발급사 번호(BIN)로 쓰이지 않는 9999로 시작한다.
 * 첫 호출 때 오늘 기준 100일 치를 한 번 만들고 그 뒤로는 같은 목록을 자른다(커서가 겹치거나 빠지지 않게).
 */

const SEED = 20261129
const DAYS = 100

/** 가맹점 구성은 가맹점 더미(개발 계정 시나리오 `?devScenario=`)를 따른다: 단말기 시나리오면 1곳, 그룹이면 22곳. */
export const dummyMerchants = () => getDummyMerchants()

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

let store: Store | null = null

const minutes = (iso: string, delta: number) => new Date(new Date(iso).getTime() + delta * 60_000).toISOString()
const earlier = (a: string, b: string) => (new Date(a).getTime() <= new Date(b).getTime() ? a : b)
const pad = (value: number) => String(value).padStart(2, '0')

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

function buildStore(now: Date): Store {
  const random = createSeededRandom(SEED)
  const nowIso = now.toISOString()
  const today = todayKey(now)
  const transactions: Transaction[] = []
  const failed: FailedTransaction[] = []

  for (let day = 0; day < DAYS; day += 1) {
    const dateKey = addDays(today, -day)
    for (const merchant of dummyMerchants().slice(0, MAX_TRANSACTION_MERCHANTS)) {
      const count = random.int(0, 7)
      for (let index = 0; index < count; index += 1) {
        const approvedAt = timeOn(dateKey, random)
        const method = random.pick(METHODS)
        const card = cardFields(random, method)
        const amount = random.int(10, 3000) * 100
        const supplyAmount = Math.round(amount / 1.1)
        const roll = random.next()
        const status: TransactionStatus = roll < 0.08 ? 'canceled' : roll < 0.12 ? 'partiallyCanceled' : 'approved'
        const canceledAmount =
          status === 'canceled' ? amount : status === 'partiallyCanceled' ? Math.round((amount * 0.4) / 100) * 100 : 0
        if (approvedAt > nowIso) continue
        transactions.push({
          id: `TX${dateKey.replaceAll('-', '')}${merchant.id.slice(-4)}${pad(index)}`,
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
          canceledAmount,
        })
      }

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
  const recentFrom = addDays(today, -2)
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
    const recent = toDateKey(tx.approvedAt) >= recentFrom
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
  store ??= buildStore(new Date())
  return store
}

const inRange = (iso: string, { from, to }: { from: string; to: string }) => {
  const key = toDateKey(iso)
  return key >= from && key <= to
}

function filterTransactions(filters: TransactionFilters, until?: string): Transaction[] {
  return getStore().transactions.filter(
    (tx) =>
      inRange(tx.approvedAt, filters) &&
      (until === undefined || tx.approvedAt <= until) &&
      (filters.merchantId === undefined || tx.merchantId === filters.merchantId) &&
      (filters.method === undefined || tx.method === filters.method) &&
      (filters.status === undefined || (filters.status === 'approved') === (tx.status === 'approved')),
  )
}

const notFound = () => new ApiError({ status: 404, code: 'UNKNOWN' })

export const buildTransactionPage = (filters: TransactionFilters, page: CursorPageParams) =>
  paginateDummy(filterTransactions(filters), page)

const DAY_MS = 24 * 60 * 60_000

/**
 * 직전 같은 길이 기간의 순매출. 오늘이면 "어제 같은 시각까지"와 비교한다(하루가 덜 끝난 오늘을 어제 전체와 비교하지 않게).
 * 서버 기준은 docs/pending-decisions.md "어제 대비 기준".
 */
function previousNetAmount(filters: TransactionFilters): number {
  const length = (new Date(filters.to).getTime() - new Date(filters.from).getTime()) / DAY_MS + 1
  const previous = { ...filters, from: addDays(filters.from, -length), to: addDays(filters.to, -length) }
  const until = new Date(Date.now() - length * DAY_MS).toISOString()
  return filterTransactions(previous, until).reduce((sum, tx) => sum + tx.amount - tx.canceledAmount, 0)
}

export function buildTransactionSummary(filters: TransactionFilters): TransactionSummary {
  const rows = filterTransactions(filters)
  const days = new Map<string, { date: string; count: number; netAmount: number }>()
  let approvedAmount = 0
  let canceledAmount = 0
  let canceledCount = 0
  for (const tx of rows) {
    approvedAmount += tx.amount
    canceledAmount += tx.canceledAmount
    if (tx.canceledAmount > 0) canceledCount += 1
    const date = toDateKey(tx.approvedAt)
    const day = days.get(date) ?? { date, count: 0, netAmount: 0 }
    day.count += 1
    day.netAmount += tx.amount - tx.canceledAmount
    days.set(date, day)
  }
  return {
    totalCount: rows.length,
    approvedCount: rows.length,
    approvedAmount,
    canceledCount,
    canceledAmount,
    netAmount: approvedAmount - canceledAmount,
    previousNetAmount: previousNetAmount(filters),
    days: [...days.values()],
  }
}

export function buildTransaction(id: string): Transaction {
  const found = getStore().transactions.find((tx) => tx.id === id)
  if (!found) throw notFound()
  return found
}

export const buildFailedTransactionPage = (filters: FailedTransactionFilters, page: CursorPageParams) =>
  paginateDummy(
    getStore().failed.filter(
      (item) =>
        inRange(item.attemptedAt, filters) &&
        (filters.merchantId === undefined || item.merchantId === filters.merchantId) &&
        (filters.method === undefined || item.method === filters.method),
    ),
    page,
  )

export function buildFailedTransaction(id: string): FailedTransaction {
  const found = getStore().failed.find((item) => item.id === id)
  if (!found) throw notFound()
  return found
}

export const buildCancelRequestPage = (filters: CancelRequestFilters, page: CursorPageParams) =>
  paginateDummy(
    getStore().cancelRequests.filter(
      (item) =>
        inRange(item.requestedAt, filters) &&
        (filters.merchantId === undefined || item.merchantId === filters.merchantId) &&
        (filters.status === undefined || item.status === filters.status),
    ),
    page,
  )

export function buildCancelRequest(id: string): CancelRequest {
  const found = getStore().cancelRequests.find((item) => item.id === id)
  if (!found) throw notFound()
  return found
}
