import { z } from 'zod'

import { cursorPageSchema, dummyResponse, type CursorPage, type CursorPageParams } from '@/shared/api'

import { buildPaymentRequestDetail, buildPaymentRequestPage, buildSentPaymentRequest } from './payment-request-dummy'

/**
 * 결제 요청(문자·카카오톡 결제 링크). 두 채널은 같은 도메인이고 `channel`만 다르다.
 * 상태는 두 축으로 나눈다: 결제 링크 상태(`linkStatus`)와 메시지 전달 상태(`delivery`).
 * 서버 계약 전 더미다. 각 함수의 `dummyResponse(...)` 한 줄을 실제 호출로 바꾸고 dummy 파일을 지운다.
 * 고객 성명·번호는 개인정보라 목록·상세는 서버가 가린 값(`masked*`)만 받는다.
 */
export const PAYMENT_REQUEST_CHANNELS = ['sms', 'kakao'] as const
export type PaymentRequestChannel = (typeof PAYMENT_REQUEST_CHANNELS)[number]

/** sent: 링크가 살아 있고 결제 전 · paid: 결제완료 · expired: 유효기간 지남 · canceled: 가맹점이 취소 */
export const LINK_STATUSES = ['sent', 'paid', 'expired', 'canceled'] as const
export type LinkStatus = (typeof LINK_STATUSES)[number]

export const DELIVERY_STATUSES = ['delivered', 'failed'] as const
export type DeliveryStatus = (typeof DELIVERY_STATUSES)[number]

/** 전달 실패 사유. 모르는 값은 서버가 `unknown`으로 보낸다고 가정한다(docs/pending-decisions.md 17번). */
export const DELIVERY_FAILURE_REASONS = ['invalidNumber', 'blocked', 'notKakaoUser', 'unknown'] as const
export type DeliveryFailureReason = (typeof DELIVERY_FAILURE_REASONS)[number]

const channelSchema = z.enum(PAYMENT_REQUEST_CHANNELS)

const deliverySchema = z.object({
  status: z.enum(DELIVERY_STATUSES),
  failureReason: z.enum(DELIVERY_FAILURE_REASONS).nullable(),
})

export const paymentRequestSummarySchema = z.object({
  id: z.string(),
  channel: channelSchema,
  linkStatus: z.enum(LINK_STATUSES),
  productName: z.string(),
  amount: z.number().int(),
  /** 서버가 가려서 준다(홍*동). 원문은 받지 않는다. */
  maskedCustomerName: z.string(),
  /** 서버가 가운데를 가려서 준다(010-****-1234). 원문은 받지 않는다. */
  maskedPhone: z.string(),
  sentAt: z.string(),
  delivery: deliverySchema,
})
export type PaymentRequestSummary = z.infer<typeof paymentRequestSummarySchema>

export const paymentRequestDetailSchema = paymentRequestSummarySchema.extend({
  /** 결제 서버가 만료 시각을 주는지 미정이다(docs/pending-decisions.md 17번). 없으면 표시하지 않는다. */
  expiresAt: z.string().nullable(),
  canceledAt: z.string().nullable(),
  /** 결제완료일 때 연결된 거래. 카드번호는 앞 6·뒤 4자리 외 마스킹된 값. */
  payment: z
    .object({
      paidAt: z.string(),
      approvalNumber: z.string(),
      cardName: z.string(),
      maskedCardNumber: z.string(),
    })
    .nullable(),
})
export type PaymentRequestDetail = z.infer<typeof paymentRequestDetailSchema>

export const paymentRequestPageSchema = cursorPageSchema(paymentRequestSummarySchema)

export type PaymentRequestFilters = {
  channel: PaymentRequestChannel
  /** 한국 날짜 키(YYYY-MM-DD), 양 끝 포함 */
  from: string
  to: string
  /** 없으면 전체 */
  status?: LinkStatus
}

/** 발송 내역(최근 발송 순). */
export function fetchPaymentRequests(
  filters: PaymentRequestFilters,
  page: CursorPageParams,
  signal?: AbortSignal,
): Promise<CursorPage<PaymentRequestSummary>> {
  // 실제: 결제 서버 계약이 정해지면 바꾼다(발송 내역을 결제 서버가 줄지, 기존 /api가 줄지도 미정).
  return dummyResponse(paymentRequestPageSchema, () => buildPaymentRequestPage(filters, page), { signal })
}

/** 발송 1건. 없으면 404(`ApiError.status === 404`). */
export function fetchPaymentRequest(
  channel: PaymentRequestChannel,
  id: string,
  signal?: AbortSignal,
): Promise<PaymentRequestDetail> {
  return dummyResponse(paymentRequestDetailSchema, () => buildPaymentRequestDetail(channel, id), { signal })
}

/** 폼 기본 검증 기준. 실제 허용 여부는 결제 서버가 판단한다(docs/pending-decisions.md 12번 "서버 검증 기준"). */
export const PAYMENT_REQUEST_LIMITS = {
  minAmount: 1_000,
  productNameMax: 40,
  customerNameMax: 20,
} as const

export type SendPaymentRequestInput = {
  channel: PaymentRequestChannel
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
 * 결제 링크를 보낸다. 기존 `/api` 서버가 아니라 사용자가 만든 **별도 결제 서버**(`env.paymentApiBaseUrl`,
 * `VITE_PAYMENT_API_BASE_URL`)로 간다. 지금은 더미라 실제 호출하지 않는다.
 * 실제 호출로 바꿀 때:
 * - 다른 출처라 CSP `connect-src`에 그 출처를 더해야 한다(vite.config.ts `cspPlugin`은 지금 `VITE_API_BASE_URL`만 더한다).
 * - 결제 서버에 CORS(preflight) 설정이 필요하다.
 * - 인증(같은 Bearer 토큰인지)·요청/응답 필드·오류 코드는 미정(docs/pending-decisions.md 17번).
 *   `apiJson`은 `/api` 서버 전용이라 결제 서버용 요청 함수를 따로 둘지 함께 정한다.
 */
export function sendPaymentRequest(input: SendPaymentRequestInput, signal?: AbortSignal): Promise<SentPaymentRequest> {
  return dummyResponse(sentPaymentRequestSchema, () => buildSentPaymentRequest(input), { signal, delayMs: 800 })
}
