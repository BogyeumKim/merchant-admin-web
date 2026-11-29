import { z } from 'zod'

import { cursorPageSchema, dummyResponse, type CursorPage, type CursorPageParams } from '@/shared/api'

import {
  CANCEL_REJECT_REASONS,
  CANCEL_REQUEST_STATUSES,
  PAYMENT_METHODS,
  type CancelRequestStatus,
} from '../model/codes'

import { buildCancelRequest, buildCancelRequestPage } from './transaction-dummy'

/** 가맹점이 보낸 거래 취소 요청 한 건. 원거래 정보 일부를 함께 받는다(목록에서 원거래를 따로 부르지 않게). */
export const cancelRequestSchema = z.object({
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
  merchantId?: string
  status?: CancelRequestStatus
}

const cancelRequestPageSchema = cursorPageSchema(cancelRequestSchema)

/** `GET /api/transactions/cancel-requests?from&to&merchantId&status&cursor&size` 자리. */
export function fetchCancelRequests(
  filters: CancelRequestFilters,
  page: CursorPageParams,
  signal?: AbortSignal,
): Promise<CursorPage<CancelRequest>> {
  return dummyResponse(cancelRequestPageSchema, () => buildCancelRequestPage(filters, page), { signal })
}

/** `GET /api/transactions/cancel-requests/:id` 자리. 없으면 404. */
export function fetchCancelRequest(id: string, signal?: AbortSignal): Promise<CancelRequest> {
  return dummyResponse(cancelRequestSchema, () => buildCancelRequest(id), { signal })
}
