import { z } from 'zod'

import type { ApiError } from '@/shared/api'

const PAYMENT_REQUEST_FIELDS = ['amount', 'productName', 'customerName', 'customerPhone'] as const
export type PaymentRequestField = (typeof PAYMENT_REQUEST_FIELDS)[number]

/** 서버 `fieldErrors`의 `reason`은 화면에 쓰지 않는다(서버 문구·언어가 화면과 다름). 어느 칸인지만 읽는다. */
const fieldErrorsSchema = z.array(z.looseObject({ field: z.string() }))

/**
 * 결제 요청 400 `BAD_REQUEST`에서 서버가 거절한 입력 칸(아는 칸만, 입력 순서). 칸 정보가 없으면 빈 배열.
 * 서버 계약: `data.fieldErrors = [{ field, reason }]`(서버 결제 요청 샘플 API).
 */
export function paymentRequestRejectedFields(error: Pick<ApiError, 'code' | 'extras'>): PaymentRequestField[] {
  if (error.code !== 'BAD_REQUEST') return []
  const parsed = fieldErrorsSchema.safeParse(error.extras.fieldErrors)
  if (!parsed.success) return []
  const fields = new Set(parsed.data.map((entry) => entry.field))
  return PAYMENT_REQUEST_FIELDS.filter((field) => fields.has(field))
}
