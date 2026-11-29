import { z } from 'zod'

import { dummyResponse } from '@/shared/api'

import { dummyMerchants } from './transaction-dummy'

/**
 * 계정이 볼 수 있는 가맹점 목록(그룹 계정의 가맹점 선택). 거래 조회 화면만 써서 우선 transaction entity에 둔다.
 * 정산 등 다른 탭도 쓰게 되면 `entities/merchant`로 옮긴다.
 */
export const merchantOptionsSchema = z.object({
  merchants: z.array(z.object({ id: z.string(), name: z.string() })),
})
export type MerchantOption = z.infer<typeof merchantOptionsSchema>['merchants'][number]

/** `GET /api/merchants` 자리. */
export function fetchMerchantOptions(signal?: AbortSignal): Promise<{ merchants: MerchantOption[] }> {
  return dummyResponse(merchantOptionsSchema, () => ({ merchants: dummyMerchants() }), { signal, delayMs: 0 })
}
