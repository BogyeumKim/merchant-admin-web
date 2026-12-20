import { z } from 'zod'

import { dummyResponse } from '@/shared/api'

import { fetchMerchant } from './merchant-detail-api'
import { buildSettlementInfo } from './settlement-info-dummy'

/** 수수료율을 보여 주는 결제수단(순서 = 화면 순서). */
export const FEE_METHODS = ['credit', 'check', 'easyPay', 'overseas'] as const
export type FeeMethod = (typeof FEE_METHODS)[number]

/**
 * 계좌번호는 서버가 가린 값만 받는다(`***-****-1234`처럼 끝 4자리만 숫자). 원문이 오면 화면에 그리지 않고
 * `INVALID_RESPONSE`로 실패시킨다: 클라이언트에서 가리면 원문이 메모리·캐시에 남는다.
 */
const MASKED_ACCOUNT = /^[*-]*\d{4}$/

const settlementInfoSchema = z.object({
  merchantId: z.string(),
  /** 상호(화면 머리에 "어느 가맹점인지" 보인다). 가맹점 상세와 같이 없을 수 있다. */
  merchantName: z.string().optional(),
  /** 은행 코드. 이름은 화면 언어로 붙인다(`shared/lib/bank.ts`). */
  bankCode: z.string(),
  accountNumberMasked: z.string().regex(MASKED_ACCOUNT),
  /** 결제일 다음 영업일 기준 입금일(D+N의 N). */
  cycleDays: z.number().int().min(0).max(30),
  /** 결제수단별 수수료율(%, 부가세 별도). 서버가 주는 수단만 그린다. */
  fees: z.array(z.object({ method: z.enum(FEE_METHODS), ratePercent: z.number().min(0).max(100) })),
})
export type SettlementInfo = z.infer<typeof settlementInfoSchema>

/**
 * 가맹점 한 곳의 정산 계좌·주기·수수료율(보기 전용, 변경은 고객센터).
 * TODO(서버 계약 전): 서버가 생기면 아래 한 줄을
 * `apiJson(\`/api/merchants/${encodeURIComponent(mid)}/settlement-info\`, settlementInfoSchema, { signal })`로 바꾸고
 * `settlement-info-dummy.ts`를 지운다. 범위 밖이거나 없는 MID는 404로 가정한다.
 * 그때까지 가맹점(MID·상호·범위 확인)은 실제 가맹점 검색으로 받고, 계좌·주기·수수료만 더미다.
 * MID 모양 검사(`isItemId`, 틀리면 404)는 지금 `fetchMerchant`가 한다. 직접 경로로 바꿀 때 그 검사를 이 함수로 옮긴다.
 */
export async function fetchSettlementInfo(mid: string, signal?: AbortSignal): Promise<SettlementInfo> {
  const merchant = await fetchMerchant(mid, signal)
  return dummyResponse(
    settlementInfoSchema,
    () => ({ merchantId: merchant.merchantId, merchantName: merchant.merchantName, ...buildSettlementInfo(mid) }),
    { signal },
  )
}
