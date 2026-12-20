import { z } from 'zod'

import type { ScopeFilter } from '@/entities/merchant'
import {
  ApiError,
  cursorPageWithTotalSchema,
  dummyResponse,
  type CursorPageParams,
  type CursorPageWithTotal,
  type SortOrder,
} from '@/shared/api'
import { isItemId } from '@/shared/lib/item-id'

import { buildCashReceiptDetail, buildCashReceiptPage } from './cash-receipt-dummy'

/** 소득공제(개인) / 지출증빙(사업자) */
export const CASH_RECEIPT_PURPOSES = ['incomeDeduction', 'expenseProof'] as const
export type CashReceiptPurpose = (typeof CASH_RECEIPT_PURPOSES)[number]

export const CASH_RECEIPT_STATUSES = ['issued', 'canceled'] as const
export type CashReceiptStatus = (typeof CASH_RECEIPT_STATUSES)[number]

/** 원거래 결제 수단(현금영수증이 붙는 현금성 결제). */
export const CASH_PAYMENT_METHODS = ['bankTransfer', 'virtualAccount', 'cash'] as const
export type CashPaymentMethod = (typeof CASH_PAYMENT_METHODS)[number]

/**
 * 식별번호(휴대폰·사업자·현금영수증카드 번호)는 **서버가 마스킹한 값만** 받는다. 원문 보기 기능은 없다.
 * `*`가 없는 값은 원문이 새어 나온 것으로 보고 응답 전체를 거부한다(`INVALID_RESPONSE`).
 */
const maskedIdentifierSchema = z.string().regex(/\*/, 'identifier must be masked')

const cashReceiptSummarySchema = z.object({
  id: z.string(),
  /** 발행(또는 취소된 건의 원래 발행) 시각, ISO */
  issuedAt: z.string(),
  /** 거래 금액(원). 취소 건도 양수로 오고 화면이 취소 표시를 한다. */
  amount: z.number().int(),
  purpose: z.enum(CASH_RECEIPT_PURPOSES),
  status: z.enum(CASH_RECEIPT_STATUSES),
  maskedIdentifier: maskedIdentifierSchema,
})
export type CashReceiptSummary = z.infer<typeof cashReceiptSummarySchema>

/** `total`: count = 건수, amount = 발행 금액 합(취소 건은 뺀다), canceledCount = 취소 건수. */
const cashReceiptPageSchema = cursorPageWithTotalSchema(cashReceiptSummarySchema)

const cashReceiptDetailSchema = cashReceiptSummarySchema.extend({
  approvalNumber: z.string(),
  supplyAmount: z.number().int(),
  vat: z.number().int(),
  serviceFee: z.number().int(),
  canceledAt: z.string().nullable(),
  /** 별도 발급(원거래 없이 발행)이면 null. */
  originalTransaction: z
    .object({ id: z.string(), approvalNumber: z.string(), paymentMethod: z.enum(CASH_PAYMENT_METHODS) })
    .nullable(),
})
export type CashReceiptDetail = z.infer<typeof cashReceiptDetailSchema>

/** 날짜는 한국 날짜 키(YYYY-MM-DD, 양 끝 포함). */
export type CashReceiptFilters = {
  from: string
  to: string
  /** 고른 범위. 없으면 계정 전체. */
  scope?: ScopeFilter
  /** 고른 상태(여러 개 중 하나라도 맞으면). 없거나 비었으면 전체. */
  statuses?: readonly CashReceiptStatus[]
  /** 거래 금액 범위(원, 양 끝 포함) */
  minAmount?: number
  maxAmount?: number
  /** 발행 시각 정렬. 없으면 최신순. */
  sort?: SortOrder
  /** 검색어(승인번호·식별번호 끝자리). 화면 메모리에만 있고 주소·로그에 남기지 않는다. */
  query?: string
}

/**
 * 서버: `apiJson(\`/api/cash-receipts${toQueryString({ from, to, scopeLevel: scope?.level, scopeId: scope?.id, status,
 * minAmount, maxAmount, sort, query, cursor, size })}\`, cashReceiptPageSchema, { signal })`
 */
export function fetchCashReceipts(
  filters: CashReceiptFilters,
  page: CursorPageParams,
  signal?: AbortSignal,
): Promise<CursorPageWithTotal<CashReceiptSummary>> {
  return dummyResponse(cashReceiptPageSchema, () => buildCashReceiptPage(filters, page), { signal })
}

/** 서버: `apiJson(\`/api/cash-receipts/${encodeURIComponent(id)}\`, cashReceiptDetailSchema, { signal })`. 없는 id는 404. */
export function fetchCashReceipt(id: string, signal?: AbortSignal): Promise<CashReceiptDetail> {
  if (!isItemId(id)) return Promise.reject(new ApiError({ status: 404, code: 'UNKNOWN' }))
  return dummyResponse(cashReceiptDetailSchema, () => buildCashReceiptDetail(id), { signal })
}
