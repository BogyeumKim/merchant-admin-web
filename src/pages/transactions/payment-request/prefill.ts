import { z } from 'zod'

import { PAYMENT_REQUEST_LIMITS } from '@/entities/payment-request'

/**
 * 결제 요청 폼에 미리 채울 값(실패한 결제 상세의 [다시 결제 요청]). 금액·상품명뿐이고 고객 정보는 넘기지 않는다.
 * 주소가 아니라 기록 상태(history state, `navigate(path, { state })`)로만 넘긴다: 주소는 nav.state로 앱에 가고 기록에 남는다.
 */
export type PaymentRequestPrefill = { amount: number; productName?: string | undefined }

/**
 * 기록 상태는 누구나 바꿀 수 있는 값이라 받는 쪽에서 폼 규칙과 같은 범위로 다시 검사한다.
 * 금액은 최소 요청 금액 이상의 안전한 정수, 상품명은 앞뒤 공백을 뺀 1~최대 글자(없어도 된다). 하나라도 틀리면 통째로 버린다(빈 폼).
 */
const prefillSchema = z.object({
  amount: z.number().int().min(PAYMENT_REQUEST_LIMITS.minAmount).max(PAYMENT_REQUEST_LIMITS.maxAmount),
  productName: z.string().trim().min(1).max(PAYMENT_REQUEST_LIMITS.productNameMax).optional(),
})

/** 기록 상태에서 미리 채울 값을 꺼낸다. 없거나 틀리면 `undefined`. */
export function readPrefill(state: unknown): PaymentRequestPrefill | undefined {
  if (typeof state !== 'object' || state === null || !('prefill' in state)) return undefined
  const parsed = prefillSchema.safeParse(state.prefill)
  return parsed.success ? parsed.data : undefined
}
