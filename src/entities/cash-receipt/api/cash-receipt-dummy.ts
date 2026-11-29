import { ApiError, createSeededRandom, paginateDummy, type CursorPageParams } from '@/shared/api'
import { toDateKey } from '@/shared/lib/date'

import type { CashReceiptDetail, CashReceiptFilters } from './cash-receipt-api'

const RECEIPT_COUNT = 140
const pad = (value: number, length: number) => String(value).padStart(length, '0')

let cache: CashReceiptDetail[] | null = null

/** 최근 약 100일의 가짜 발행 내역(최신순). 식별번호는 처음부터 마스킹된 값만 만든다. */
function allReceipts(): CashReceiptDetail[] {
  if (cache) return cache
  const random = createSeededRandom(5_2026_1129)
  let at = Date.now() - random.int(10, 90) * 60_000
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
  cache = rows
  return rows
}

export function buildCashReceiptPage(filters: CashReceiptFilters, page: CursorPageParams) {
  const rows = allReceipts().filter((row) => {
    const key = toDateKey(row.issuedAt)
    return key >= filters.from && key <= filters.to
  })
  const result = paginateDummy(rows, page)
  return {
    ...result,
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
