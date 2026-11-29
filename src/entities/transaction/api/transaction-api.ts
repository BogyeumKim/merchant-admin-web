import { z } from 'zod'

import { cursorPageSchema, dummyResponse, type CursorPage, type CursorPageParams } from '@/shared/api'

import { PAYMENT_METHODS, TRANSACTION_STATUSES, type PaymentMethod, type TransactionStatusFilter } from '../model/codes'

import { buildTransaction, buildTransactionPage, buildTransactionSummary } from './transaction-dummy'

/** 거래 한 건(목록과 상세가 같은 모양). 시각은 ISO 문자열, 금액은 원 단위 정수. */
export const transactionSchema = z.object({
  id: z.string(),
  merchantId: z.string(),
  merchantName: z.string(),
  approvedAt: z.string(),
  approvalNumber: z.string(),
  method: z.enum(PAYMENT_METHODS),
  /** 카드사·간편결제사 이름. 없으면 결제수단 이름을 쓴다. */
  issuer: z.string().nullable(),
  /** 앞 6자리·뒤 4자리 외 마스킹("9999-12**-****-1234"). 간편결제는 없을 수 있다. */
  maskedCardNumber: z.string().nullable(),
  /** 0 = 일시불 */
  installmentMonths: z.number().int().min(0),
  productName: z.string(),
  amount: z.number().int(),
  supplyAmount: z.number().int(),
  vatAmount: z.number().int(),
  status: z.enum(TRANSACTION_STATUSES),
  canceledAt: z.string().nullable(),
  /** 취소된 금액(부분취소면 일부). 취소가 없으면 0. */
  canceledAmount: z.number().int().min(0),
})
export type Transaction = z.infer<typeof transactionSchema>

export type TransactionFilters = {
  /** 한국 날짜 키 YYYY-MM-DD, 양 끝 포함 */
  from: string
  to: string
  /** 없으면 계정의 모든 가맹점 */
  merchantId?: string
  method?: PaymentMethod
  status?: TransactionStatusFilter
}

/**
 * 필터 결과 전체 기준 합계(페이지 단위가 아님). 날짜별 묶음 제목의 건수·합계도 여기서 받는다:
 * 목록 페이지가 날짜 중간에서 끊겨도 그날 합계가 맞게 보이도록.
 */
export const transactionSummarySchema = z.object({
  totalCount: z.number().int(),
  approvedCount: z.number().int(),
  approvedAmount: z.number().int(),
  canceledCount: z.number().int(),
  canceledAmount: z.number().int(),
  /** 승인 합계 - 취소 합계 */
  netAmount: z.number().int(),
  /**
   * 직전 같은 길이 기간의 순매출(오늘이면 어제 같은 시각까지). 거래 탭 "어제보다 +12%"에 쓴다. 비교할 수 없으면 `null`.
   * 서버에 요청할 필드다(docs/pending-decisions.md "어제 대비 기준").
   */
  previousNetAmount: z.number().int().nullable(),
  days: z.array(z.object({ date: z.string(), count: z.number().int(), netAmount: z.number().int() })),
})
export type TransactionSummary = z.infer<typeof transactionSummarySchema>

const transactionPageSchema = cursorPageSchema(transactionSchema)

/** 서버가 생기면 `apiJson(\`/api/transactions${toQueryString({ ...filters, cursor, size })}\`, …)`로 바꾼다. */
export function fetchTransactions(
  filters: TransactionFilters,
  page: CursorPageParams,
  signal?: AbortSignal,
): Promise<CursorPage<Transaction>> {
  return dummyResponse(transactionPageSchema, () => buildTransactionPage(filters, page), { signal })
}

/** `GET /api/transactions/summary?from&to&merchantId&method&status` 자리. */
export function fetchTransactionSummary(
  filters: TransactionFilters,
  signal?: AbortSignal,
): Promise<TransactionSummary> {
  return dummyResponse(transactionSummarySchema, () => buildTransactionSummary(filters), { signal })
}

/** `GET /api/transactions/:id` 자리. 없으면 404. */
export function fetchTransaction(id: string, signal?: AbortSignal): Promise<Transaction> {
  return dummyResponse(transactionSchema, () => buildTransaction(id), { signal })
}
