import { z } from 'zod'

import { dummyResponse } from '@/shared/api'

import { SCOPE_LEVELS, type AccountScope } from '../model/scope'

import { buildAccountScope } from './merchant-dummy'
import { serverFeaturesSchema } from './merchant-features-api'

export const accountScopeSchema = z.object({
  displayName: z.string().min(1),
  levels: z.array(z.enum(SCOPE_LEVELS)).min(1),
  merchantCount: z.number().int().min(0),
  paymentTypes: z.array(z.number().int()),
  features: serverFeaturesSchema,
}) satisfies z.ZodType<AccountScope>

/**
 * 계정 범위(단계·가맹점 수·결제 유형·기능 상태). 계정 종류와 상관없이 같은 모양이다.
 * TODO(서버 계약 변경 예정): 서버 API가 정해지면 아래 한 줄을 `apiJson('/api/...', accountScopeSchema, { signal })`로 바꾸고
 * `buildAccountScope`(merchant-dummy.ts)를 지운다. 이전 계약(userType별 me/features·summary,
 * `fetchAccountFeatureSource`)은 `merchant-features-api.ts`에 남아 있지만 화면은 쓰지 않는다.
 * 더미는 지연 0(메뉴 목록·전체메뉴 머리는 이 응답까지 스켈레톤이다. 실기기 응답 시점의 배치 확인은 지연을 잠시 올려 본다).
 */
export function fetchAccountScope(signal?: AbortSignal): Promise<AccountScope> {
  return dummyResponse(accountScopeSchema, buildAccountScope, { signal, delayMs: 0 })
}
