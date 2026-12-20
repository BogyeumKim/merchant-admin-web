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

import {
  CANCEL_REJECT_REASONS,
  CANCEL_REQUEST_STATUSES,
  PAYMENT_METHODS,
  type CancelRequestStatus,
  type PaymentMethod,
} from '../model/codes'

import { buildCancelRequest, buildCancelRequestPage } from './transaction-dummy'

/** 가맹점이 보낸 거래 취소 요청 한 건. 원거래 정보 일부를 함께 받는다(목록에서 원거래를 따로 부르지 않게). */
const cancelRequestSchema = z.object({
  id: z.string(),
  merchantId: z.string(),
  merchantName: z.string(),
  requestedAt: z.string(),
  status: z.enum(CANCEL_REQUEST_STATUSES),
  /** 취소 완료·거절된 시각. 처리 전이면 null. */
  processedAt: z.string().nullable(),
  /** 거절일 때만 */
  rejectReason: z.enum(CANCEL_REJECT_REASONS).nullable(),
  transactionId: z.string(),
  transactionApprovedAt: z.string(),
  method: z.enum(PAYMENT_METHODS),
  issuer: z.string().nullable(),
  /** 원거래 금액 */
  originalAmount: z.number().int(),
  /** 취소 요청 금액. 원거래 금액보다 작으면 부분 취소. */
  cancelAmount: z.number().int(),
})
export type CancelRequest = z.infer<typeof cancelRequestSchema>

export type CancelRequestFilters = {
  /** 요청일 기준 */
  from: string
  to: string
  scope?: ScopeFilter
  /** 고른 상태(여러 개 중 하나라도 맞으면). 없거나 비었으면 전체. */
  statuses?: readonly CancelRequestStatus[]
  method?: PaymentMethod
  /** 취소 요청 금액 범위(원, 양 끝 포함) */
  minAmount?: number
  maxAmount?: number
  /** 시각 정렬. 없으면 최신순. */
  sort?: SortOrder
  /** 검색어(더미: 가맹점명·승인번호 등). 화면 메모리에만 있고 주소·로그에 남기지 않는다. */
  query?: string
}

/** `total.amount`는 요청 금액 합(처리 상태가 섞여 있어 화면은 건수만 쓴다). */
const cancelRequestPageSchema = cursorPageWithTotalSchema(cancelRequestSchema)

/** `GET /api/transactions/cancel-requests?from&to&scopeLevel&scopeId&status&method&minAmount&maxAmount&sort&query&cursor&size` 자리. */
export function fetchCancelRequests(
  filters: CancelRequestFilters,
  page: CursorPageParams,
  signal?: AbortSignal,
): Promise<CursorPageWithTotal<CancelRequest>> {
  return dummyResponse(cancelRequestPageSchema, () => buildCancelRequestPage(filters, page), { signal })
}

/** `GET /api/transactions/cancel-requests/:id` 자리. 없으면 404. */
export function fetchCancelRequest(id: string, signal?: AbortSignal): Promise<CancelRequest> {
  if (!isItemId(id)) return Promise.reject(new ApiError({ status: 404, code: 'UNKNOWN' }))
  return dummyResponse(cancelRequestSchema, () => buildCancelRequest(id), { signal })
}
