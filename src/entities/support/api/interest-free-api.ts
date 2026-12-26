import { z } from 'zod'

import { cardFields } from '@/entities/transaction'
import { apiJson } from '@/shared/api'

const dateKeySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)

/** 카드사 무이자 할부 행사 한 건. 끝나는 날이 정해지지 않은 행사는 `to`가 없다. */
const interestFreeEventSchema = z.object({
  id: z.string(),
  /** 이름은 거래 화면과 같게 키로 붙인다(`cardIssuerText`). `issuerName`은 "국민"처럼 짧은 서버 이름. */
  cardIssuer: cardFields.cardIssuer,
  issuerName: z.string(),
  from: dateKeySchema,
  to: dateKeySchema.optional(),
  /** 무이자가 되는 최소 결제 금액(원) */
  minAmount: z.number().int().optional(),
  /** 무이자 할부 개월(작은 수부터) */
  months: z.array(z.number().int().min(2)),
})
export type InterestFreeEvent = z.infer<typeof interestFreeEventSchema>

const interestFreeListSchema = z.object({ items: z.array(interestFreeEventSchema) })

/** 진행 중이거나 앞으로 시작할 행사만, 카드사 이름순(서버 정렬). 수십 건이라 페이지를 나누지 않는다. */
export function fetchInterestFreeEvents(signal?: AbortSignal): Promise<z.infer<typeof interestFreeListSchema>> {
  return apiJson('/api/interest-free-events', interestFreeListSchema, { signal })
}
