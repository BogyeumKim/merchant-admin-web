import type { z } from 'zod'

import { dummyResponse } from '@/shared/api'

import { buildMerchantDetail } from './merchant-detail-dummy'
import { myFeaturesSchema } from './merchant-features-api'

/**
 * 가맹점 한 곳의 상세(전체메뉴 > 가맹점 정보). 상호·MID·상태·결제 유형·결제 서비스 상태만 받는다.
 * 사업자번호·연락처·계좌 원문은 화면에 두지 않으므로 받지도 않는다. 정산 정보(주기·계좌 마스킹)는 서버 계약 뒤에 더한다.
 * 모양은 MID 계정용 `me/features` 응답과 같다(가맹점 하나의 기능 상태).
 */
export const merchantDetailSchema = myFeaturesSchema
export type MerchantDetail = z.infer<typeof merchantDetailSchema>

/**
 * TODO(서버 계약 전, 상세 API는 서버 확인 중): 서버가 생기면 아래 한 줄을
 * `apiJson(\`/api/merchants/${encodeURIComponent(mid)}\`, merchantDetailSchema, { signal })`로 바꾸고
 * `merchant-detail-dummy.ts`를 지운다. 범위 밖이거나 없는 MID는 404 `MERCHANT_NOT_FOUND`로 가정한다.
 */
export function fetchMerchant(mid: string, signal?: AbortSignal): Promise<MerchantDetail> {
  return dummyResponse(merchantDetailSchema, () => buildMerchantDetail(mid), { signal })
}
