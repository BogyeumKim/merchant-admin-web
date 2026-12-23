import { z } from 'zod'

import { scopeParams, type ScopeFilter } from '@/entities/merchant'
import {
  ApiError,
  apiJson,
  countAmountSchema,
  cursorPageSchema,
  toQueryString,
  type CursorPage,
  type CursorPageParams,
  type ListTotal,
  type SortOrder,
} from '@/shared/api'
import { isItemId } from '@/shared/lib/item-id'

/**
 * 결제 요청(문자·카카오톡 결제 링크). 두 채널은 같은 도메인이고 `channel`만 다르다.
 * 상태는 두 축으로 나눈다: 결제 링크 상태(`linkStatus`)와 메시지 전달 상태(`delivery`).
 * 서버(`/api/payment-requests/**`)는 값이 없는 항목을 빼고 보낸다.
 * 고객 성명·번호는 개인정보라 목록·상세는 서버가 가린 값(`masked*`)만 받는다.
 */
export const PAYMENT_REQUEST_CHANNELS = ['sms', 'kakao'] as const
export type PaymentRequestChannel = (typeof PAYMENT_REQUEST_CHANNELS)[number]

/** sent: 링크가 살아 있고 결제 전 · paid: 결제완료 · expired: 유효기간 지남 · canceled: 링크나 결제가 취소됨 */
export const LINK_STATUSES = ['sent', 'paid', 'expired', 'canceled'] as const
export type LinkStatus = (typeof LINK_STATUSES)[number]

export const DELIVERY_STATUSES = ['delivered', 'failed'] as const
export type DeliveryStatus = (typeof DELIVERY_STATUSES)[number]

/** 전달 실패 사유. 구분할 수 없으면 서버가 `unknown`으로 보낸다. */
export const DELIVERY_FAILURE_REASONS = ['invalidNumber', 'blocked', 'notKakaoUser', 'unknown'] as const
export type DeliveryFailureReason = (typeof DELIVERY_FAILURE_REASONS)[number]

const channelSchema = z.enum(PAYMENT_REQUEST_CHANNELS)

const deliverySchema = z.object({
  status: z.enum(DELIVERY_STATUSES),
  failureReason: z.enum(DELIVERY_FAILURE_REASONS).optional().catch('unknown'),
})

export const paymentRequestSummarySchema = z.object({
  id: z.string(),
  channel: channelSchema,
  merchantId: z.string(),
  merchantName: z.string().optional(),
  linkStatus: z.enum(LINK_STATUSES),
  productName: z.string(),
  amount: z.number().int(),
  /** 서버가 가려서 준다(홍*동). 원문은 받지 않는다. */
  maskedCustomerName: z.string().optional(),
  /** 서버가 가운데를 가려서 준다(010-****-1234). 원문은 받지 않는다. */
  maskedPhone: z.string().optional(),
  sentAt: z.string(),
  /** 전달 결과를 아직 모르면 없다. */
  delivery: deliverySchema.optional(),
})
export type PaymentRequestSummary = z.infer<typeof paymentRequestSummarySchema>

export const paymentRequestDetailSchema = paymentRequestSummarySchema.extend({
  expiresAt: z.string().optional(),
  canceledAt: z.string().optional(),
  /** 연결된 거래(결제완료, 또는 결제한 뒤 취소). 카드번호는 서버가 가린 값. */
  payment: z
    .object({
      paidAt: z.string(),
      approvalNumber: z.string().optional(),
      cardName: z.string().optional(),
      maskedCardNumber: z.string().optional(),
    })
    .optional(),
})
export type PaymentRequestDetail = z.infer<typeof paymentRequestDetailSchema>

const paymentRequestPageSchema = cursorPageSchema(paymentRequestSummarySchema)

export type PaymentRequestFilters = {
  channel: PaymentRequestChannel
  /** 한국 날짜 키(YYYY-MM-DD), 양 끝 포함 */
  from: string
  to: string
  /** 고른 범위. 없으면 계정 전체. */
  scope?: ScopeFilter
  /** 고른 상태(여러 개 중 하나라도 맞으면). 없거나 비었으면 전체. */
  statuses?: readonly LinkStatus[]
  /** 요청 금액 범위(원, 양 끝 포함) */
  minAmount?: number
  maxAmount?: number
  /** 발송 시각 정렬. 없으면 최신순. */
  sort?: SortOrder
  /** 검색어(상품명). 화면 메모리에만 있고 주소·로그에 남기지 않는다. */
  query?: string
}

const listParams = ({ channel, from, to, scope, statuses, minAmount, maxAmount, query }: PaymentRequestFilters) => ({
  channel,
  from,
  to,
  ...scopeParams(scope),
  status: statuses?.join(','),
  minAmount,
  maxAmount,
  q: query,
})

/** 발송 내역(기본 최근 발송 순, `sort`로 바꾼다). */
export function fetchPaymentRequests(
  filters: PaymentRequestFilters,
  { cursor, size }: CursorPageParams,
  signal?: AbortSignal,
): Promise<CursorPage<PaymentRequestSummary>> {
  const sort = filters.sort === 'oldest' ? 'oldest' : undefined
  return apiJson(
    `/api/payment-requests${toQueryString({ ...listParams(filters), sort, cursor, size })}`,
    paymentRequestPageSchema,
    { signal },
  )
}

/** 목록과 같은 조건의 건수(금액은 결제 전·만료가 섞여 있어 화면이 쓰지 않는다). */
export function fetchPaymentRequestSummary(filters: PaymentRequestFilters, signal?: AbortSignal): Promise<ListTotal> {
  return apiJson(`/api/payment-requests/summary${toQueryString(listParams(filters))}`, countAmountSchema, { signal })
}

/** 발송 1건. 없거나 볼 수 없으면 400 `PAYMENT_REQUEST_NOT_FOUND`. */
export function fetchPaymentRequest(id: string, signal?: AbortSignal): Promise<PaymentRequestDetail> {
  if (!isItemId(id)) return Promise.reject(new ApiError({ status: 400, code: 'PAYMENT_REQUEST_NOT_FOUND' }))
  return apiJson(`/api/payment-requests/${encodeURIComponent(id)}`, paymentRequestDetailSchema, { signal })
}

/** 폼 기본 검증 기준. 실제 허용 여부는 결제 서버가 판단한다(docs/pending-decisions.md 12번 "서버 검증 기준"). */
export const PAYMENT_REQUEST_LIMITS = {
  /** 10원(사용자 결정 2026-12-22, 서버와 같은 값). */
  minAmount: 10,
  /** 9,999,999,999원(99억, 사용자 결정 2026-12-13). 서버는 long으로 받고, JS Number 안전 범위 안이라 BigInt가 필요 없다. */
  maxAmount: 9_999_999_999,
  productNameMax: 40,
  customerNameMax: 20,
} as const

export type SendPaymentRequestInput = {
  channel: PaymentRequestChannel
  /** 보내는 가맹점(MID). 서버가 계정 범위 안인지·이 기능을 쓸 수 있는지 다시 확인한다. */
  merchantId: string
  productName: string
  amount: number
  /** 개인정보: 요청 본문에만 싣는다. 로그·브리지·URL·쿼리 키·캐시 목록 금지. */
  customerName: string
  /** 숫자만(하이픈 없음). 개인정보: 요청 본문에만 싣는다. */
  customerPhone: string
}

export const sentPaymentRequestSchema = z.object({
  id: z.string(),
  sentAt: z.string(),
})
export type SentPaymentRequest = z.infer<typeof sentPaymentRequestSchema>

/**
 * 결제 링크를 보낸다(실제 서버 호출, 서버 결제 요청 샘플 API). 경로: 웹 → 기존 API 서버(`/api`, 같은 출처) → 결제 서버(서버 간 호출).
 * 200이면 보낸 것으로 본다(사용자 결정 2026-12-13, 멱등 키·횟수 제한 없음). 서버가 다시 검증한다:
 * - 400 `MERCHANT_NOT_FOUND`: 범위 밖·없는 가맹점. 400 `MERCHANT_FEATURE_UNAVAILABLE`: 채널 기능을 쓸 수 없음.
 * - 400 `BAD_REQUEST`: 입력 검증 실패. `data.fieldErrors`가 있으면 칸별(`paymentRequestRejectedFields`).
 *   웹 검증(길이·금액·번호)을 통과한 뒤에도 올 수 있는 것은 주로 상품명·성명의 링크(URL)·제어 문자 거절이다.
 */
export function sendPaymentRequest(input: SendPaymentRequestInput, signal?: AbortSignal): Promise<SentPaymentRequest> {
  return apiJson('/api/payment-requests', sentPaymentRequestSchema, { method: 'POST', body: input, signal })
}
