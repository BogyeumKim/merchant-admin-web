import type { PaymentRequestChannel } from '../api/payment-request-api'

/** 키에 고객 성명·번호를 넣지 않는다(개인정보가 캐시 키·devtools에 남지 않게). */
export const PAYMENT_REQUEST_QUERY_KEYS = {
  all: ['payment-request'] as const,
  channel: (channel: PaymentRequestChannel) => ['payment-request', channel] as const,
  list: (channel: PaymentRequestChannel) => ['payment-request', channel, 'list'] as const,
  detail: (channel: PaymentRequestChannel, id: string) => ['payment-request', channel, 'detail', id] as const,
}
