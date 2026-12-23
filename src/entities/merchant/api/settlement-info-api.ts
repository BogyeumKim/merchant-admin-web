import { z } from 'zod'

import { ApiError, apiJson } from '@/shared/api'
import { isItemId } from '@/shared/lib/item-id'

/** 카드 우대 등급(순서 = 화면 순서). 우대 수수료를 쓰지 않는 가맹점은 `general`·`overseas`만 온다. */
export const FEE_TYPES = ['general', 'small', 'medium1', 'medium2', 'medium3', 'overseas'] as const
export type FeeType = (typeof FEE_TYPES)[number]

const settlementInfoSchema = z.object({
  merchantId: z.string(),
  /** 상호(화면 머리에 "어느 가맹점인지" 보인다). 가맹점 상세와 같이 없을 수 있다. */
  merchantName: z.string().optional(),
  /** 은행 코드와 끝 4자리만 받는다. 이 가맹점 계좌로 입금하지 않으면(사업자·그룹 단위 지급) 없다. */
  account: z.object({ bankCode: z.string(), last4: z.string().regex(/^\d{4}$/) }).optional(),
  /** 결제일 다음 영업일 기준 입금일(D+N의 N). 주기를 이렇게 나타낼 수 없으면 없다. */
  cycleDays: z.number().int().min(0).optional(),
  /** 수수료율(%). 계약을 하나로 정할 수 없으면 빈 배열이다. */
  fees: z.array(z.object({ type: z.enum(FEE_TYPES), ratePercent: z.number().min(0).max(100) })),
})
export type SettlementInfo = z.infer<typeof settlementInfoSchema>

/** `GET /api/merchants/{mid}/settlement-info`. 없거나 볼 수 없는 가맹점은 400 `MERCHANT_NOT_FOUND`. */
export function fetchSettlementInfo(mid: string, signal?: AbortSignal): Promise<SettlementInfo> {
  if (!isItemId(mid)) return Promise.reject(new ApiError({ status: 400, code: 'MERCHANT_NOT_FOUND' }))
  return apiJson(`/api/merchants/${encodeURIComponent(mid)}/settlement-info`, settlementInfoSchema, { signal })
}
