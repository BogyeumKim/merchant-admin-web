import { z } from 'zod'

import { cursorPageSchema, dummyResponse, type CursorPage, type CursorPageParams } from '@/shared/api'

import { FAILURE_REASONS, PAYMENT_METHODS, type PaymentMethod } from '../model/codes'

import { buildFailedTransaction, buildFailedTransactionPage } from './transaction-dummy'

/** 승인이 거절된 결제 시도 한 건. */
export const failedTransactionSchema = z.object({
  id: z.string(),
  merchantId: z.string(),
  merchantName: z.string(),
  attemptedAt: z.string(),
  method: z.enum(PAYMENT_METHODS),
  issuer: z.string().nullable(),
  maskedCardNumber: z.string().nullable(),
  installmentMonths: z.number().int().min(0),
  productName: z.string(),
  amount: z.number().int(),
  /** 사장님에게 보여 줄 사유 묶음 */
  reason: z.enum(FAILURE_REASONS),
  /** 카드사·VAN 원래 응답 코드(문의할 때 쓴다) */
  responseCode: z.string(),
})
export type FailedTransaction = z.infer<typeof failedTransactionSchema>

export type FailedTransactionFilters = {
  from: string
  to: string
  merchantId?: string
  method?: PaymentMethod
}

const failedTransactionPageSchema = cursorPageSchema(failedTransactionSchema)

/** `GET /api/transactions/failed?from&to&merchantId&method&cursor&size` 자리. */
export function fetchFailedTransactions(
  filters: FailedTransactionFilters,
  page: CursorPageParams,
  signal?: AbortSignal,
): Promise<CursorPage<FailedTransaction>> {
  return dummyResponse(failedTransactionPageSchema, () => buildFailedTransactionPage(filters, page), { signal })
}

/** `GET /api/transactions/failed/:id` 자리. 없으면 404. */
export function fetchFailedTransaction(id: string, signal?: AbortSignal): Promise<FailedTransaction> {
  return dummyResponse(failedTransactionSchema, () => buildFailedTransaction(id), { signal })
}
