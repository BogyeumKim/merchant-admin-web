import { dummyMerchantIdsInScope, getDummyMerchants } from '@/entities/merchant'
import {
  ApiError,
  createSeededRandom,
  dummyNowMs,
  matchesDummyAny,
  matchesDummyQuery,
  paginateDummy,
  sortDummy,
  type CursorPageParams,
} from '@/shared/api'
import { toDateKey, todayKey } from '@/shared/lib/date'

import type { CashReceiptDetail, CashReceiptFilters } from './cash-receipt-api'

const RECEIPT_COUNT = 140
const pad = (value: number, length: number) => String(value).padStart(length, '0')

let cache: { today: string; rows: CashReceiptDetail[] } | null = null

/**
 * 최근 약 100일의 가짜 발행 내역(최신순). 식별번호는 처음부터 마스킹된 값만 만든다.
 * 시각은 더미의 "지금"(오늘 9시)부터 거슬러 정한다: 실제 지금 시각을 쓰면 여는 시각마다 날짜별 묶음·합계가 달라진다.
 */
function allReceipts(): CashReceiptDetail[] {
  const today = todayKey()
  if (cache?.today === today) return cache.rows
  const random = createSeededRandom(5_2026_1129)
  let at = dummyNowMs(today) - random.int(10, 90) * 60_000
  const rows: CashReceiptDetail[] = []
  for (let index = 1; index <= RECEIPT_COUNT; index += 1) {
    const purpose = random.chance(0.7) ? 'incomeDeduction' : 'expenseProof'
    const canceled = random.chance(0.12)
    const amount = random.int(10, 3000) * 100
    const serviceFee = random.chance(0.1) && amount >= 20_000 ? 1000 : 0
    const supplyAmount = Math.round((amount - serviceFee) / 1.1)
    const issuedAt = new Date(at).toISOString()
    rows.push({
      id: `cr-${pad(index, 5)}`,
      issuedAt,
      amount,
      purpose,
      status: canceled ? 'canceled' : 'issued',
      maskedIdentifier:
        purpose === 'incomeDeduction'
          ? `010-****-${pad(random.int(0, 9999), 4)}`
          : `***-**-*${pad(random.int(0, 9999), 4)}`,
      approvalNumber: pad(random.int(0, 999_999_999), 9),
      supplyAmount,
      vat: amount - serviceFee - supplyAmount,
      serviceFee,
      canceledAt: canceled ? new Date(at + random.int(5, 600) * 60_000).toISOString() : null,
      originalTransaction: random.chance(0.75)
        ? {
            id: `tx-${pad(index, 6)}`,
            approvalNumber: pad(random.int(0, 99_999_999), 8),
            paymentMethod: random.pick(['bankTransfer', 'virtualAccount', 'cash'] as const),
          }
        : null,
    })
    at -= random.int(20, 1800) * 60_000
  }
  cache = { today, rows }
  return rows
}

/**
 * 더미 행이 속한 가맹점(범위 거르기용). 응답 타입에는 가맹점이 없어서 행 순서로 정해 둔다(거래 더미처럼 앞 30곳에 나눔).
 * 서버가 생기면 범위 거르기는 서버가 한다.
 */
const MAX_ROW_MERCHANTS = 30

export function buildCashReceiptPage(filters: CashReceiptFilters, page: CursorPageParams) {
  const merchantIds = dummyMerchantIdsInScope(filters.scope)
  const merchants = getDummyMerchants().slice(0, MAX_ROW_MERCHANTS)
  const rowMerchantId = (index: number) => merchants[index % merchants.length]?.id
  const rows = allReceipts().filter((row, index) => {
    const key = toDateKey(row.issuedAt)
    if (key < filters.from || key > filters.to) return false
    if (!matchesDummyAny(filters.statuses, row.status)) return false
    if (filters.minAmount !== undefined && row.amount < filters.minAmount) return false
    if (filters.maxAmount !== undefined && row.amount > filters.maxAmount) return false
    if (!matchesDummyQuery(filters.query, [row.approvalNumber, row.maskedIdentifier.slice(-4)])) return false
    const merchantId = rowMerchantId(index)
    return merchantIds === null || (merchantId !== undefined && merchantIds.has(merchantId))
  })
  const issued = rows.filter((row) => row.status === 'issued')
  const result = paginateDummy(sortDummy(rows, filters.sort), page)
  return {
    ...result,
    total: {
      count: rows.length,
      amount: issued.reduce((sum, row) => sum + row.amount, 0),
      canceledCount: rows.length - issued.length,
    },
    items: result.items.map(({ id, issuedAt, amount, purpose, status, maskedIdentifier }) => ({
      id,
      issuedAt,
      amount,
      purpose,
      status,
      maskedIdentifier,
    })),
  }
}

export function buildCashReceiptDetail(id: string) {
  const receipt = allReceipts().find((row) => row.id === id)
  if (!receipt) throw new ApiError({ status: 404, code: 'UNKNOWN' })
  return receipt
}
