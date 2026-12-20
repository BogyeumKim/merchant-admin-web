import { dummyMerchantIdsInScope, getDummyMerchants } from '@/entities/merchant'
import {
  ApiError,
  createSeededRandom,
  matchesDummyAny,
  paginateDummy,
  type CursorPageParams,
  type ListTotal,
} from '@/shared/api'
import { addDays, todayKey } from '@/shared/lib/date'

import type { PrepaymentDetail, PrepaymentFilters, PrepaymentStatus } from './prepayment-api'
import { DUMMY_ACCOUNT } from './settlement-dummy'

/**
 * 선지급 더미 생성기. 서버 API가 생기면 지운다.
 * 신청 다음 날 지급, 지급 3일 뒤부터 3일 간격으로 5번 나눠 정산금에서 차감한다고 가정한다(가짜 규칙).
 * 맨 앞 세 건은 신청됨 / 지급완료 / 상환중이 늘 보이게 날짜를 고정한다.
 * 가맹점은 앞 30곳을 차례로 돌려 붙인다(가맹점 구성은 개발 계정 시나리오를 따른다).
 */

const SEED = 4_242
const COUNT = 32
const FEE_RATE = 0.012
const INSTALLMENTS = 5
const INSTALLMENT_GAP_DAYS = 3
const MAX_PREPAYMENT_MERCHANTS = 30

let cache: { today: string; rows: PrepaymentDetail[] } | null = null

function allPrepayments(): PrepaymentDetail[] {
  const today = todayKey()
  if (cache?.today === today) return cache.rows

  const rand = createSeededRandom(SEED)
  const merchants = getDummyMerchants().slice(0, MAX_PREPAYMENT_MERCHANTS)
  const rows: PrepaymentDetail[] = []
  let requestedDate = addDays(today, -1)
  for (let i = 0; i < COUNT; i += 1) {
    if (i === 1) requestedDate = addDays(today, -2)
    else if (i === 2) requestedDate = addDays(today, -9)
    else if (i > 2) requestedDate = addDays(requestedDate, -rand.int(8, 16))

    const amount = rand.int(5, 60) * 100_000
    const fee = Math.round(amount * FEE_RATE)
    const repayTotal = amount + fee
    // 신청 당일(오늘 이후 지급)이면 아직 신청됨.
    const paidDate = addDays(requestedDate, 1)
    const isPaid = paidDate < today

    const each = Math.floor(repayTotal / INSTALLMENTS / 10) * 10
    const repayments = isPaid
      ? Array.from({ length: INSTALLMENTS }, (_, n) => {
          const date = addDays(paidDate, INSTALLMENT_GAP_DAYS * (n + 1))
          const value = n === INSTALLMENTS - 1 ? repayTotal - each * (INSTALLMENTS - 1) : each
          return { date, amount: value, done: date <= today }
        })
      : []
    const repaidAmount = repayments.filter((entry) => entry.done).reduce((acc, entry) => acc + entry.amount, 0)

    let status: PrepaymentStatus = 'requested'
    if (isPaid) status = repaidAmount === 0 ? 'paid' : repaidAmount < repayTotal ? 'repaying' : 'repaid'

    const merchant = merchants[i % merchants.length] ?? { id: '', name: '' }
    rows.push({
      id: `pre-${String(COUNT - i).padStart(3, '0')}`,
      merchantId: merchant.id,
      merchantName: merchant.name,
      requestedDate,
      paidDate: isPaid ? paidDate : null,
      amount,
      fee,
      repayTotal,
      repaidAmount,
      nextRepayDate: repayments.find((entry) => !entry.done)?.date ?? null,
      repayEndDate: repayments.at(-1)?.date ?? null,
      status,
      repayments,
      account: DUMMY_ACCOUNT,
    })
  }

  cache = { today, rows }
  return rows
}

export function buildPrepaymentPage(filters: PrepaymentFilters, page: CursorPageParams) {
  const merchantIds = dummyMerchantIdsInScope(filters.scope)
  const rows = allPrepayments().filter(
    (row) =>
      row.requestedDate >= filters.from &&
      row.requestedDate <= filters.to &&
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
  return { ...paginateDummy(rows, page), total }
}

export function buildPrepaymentDetail(id: string) {
  const row = allPrepayments().find((entry) => entry.id === id)
  if (!row) throw new ApiError({ status: 404, code: 'UNKNOWN' })
  return row
}
