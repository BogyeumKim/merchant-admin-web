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

import { FAILURE_REASONS, PAYMENT_METHODS, type FailureReason, type PaymentMethod } from '../model/codes'

import { buildFailedTransaction, buildFailedTransactionPage } from './transaction-dummy'

/** 승인이 거절된 결제 시도 한 건. */
const failedTransactionSchema = z.object({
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
  scope?: ScopeFilter
  method?: PaymentMethod
  /** 고른 실패 사유(여러 개 중 하나라도 맞으면). 없거나 비었으면 전체. */
  reasons?: readonly FailureReason[]
  minAmount?: number
  maxAmount?: number
  /** 시각 정렬. 없으면 최신순. */
  sort?: SortOrder
  /** 검색어(더미: 가맹점명·승인번호 등). 화면 메모리에만 있고 주소·로그에 남기지 않는다. */
  query?: string
}

/** `total.amount`는 시도 금액 합(돈이 오가지 않았으므로 화면은 건수만 쓴다). */
const failedTransactionPageSchema = cursorPageWithTotalSchema(failedTransactionSchema)

/** `GET /api/transactions/failed?from&to&scopeLevel&scopeId&method&reason&minAmount&maxAmount&sort&query&cursor&size` 자리. */
export function fetchFailedTransactions(
  filters: FailedTransactionFilters,
  page: CursorPageParams,
  signal?: AbortSignal,
): Promise<CursorPageWithTotal<FailedTransaction>> {
  return dummyResponse(failedTransactionPageSchema, () => buildFailedTransactionPage(filters, page), { signal })
}

/** `GET /api/transactions/failed/:id` 자리. 없으면 404. */
export function fetchFailedTransaction(id: string, signal?: AbortSignal): Promise<FailedTransaction> {
  if (!isItemId(id)) return Promise.reject(new ApiError({ status: 404, code: 'UNKNOWN' }))
  return dummyResponse(failedTransactionSchema, () => buildFailedTransaction(id), { signal })
}
