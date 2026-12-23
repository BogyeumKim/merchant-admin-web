import { z } from 'zod'

import { dummyResponse } from '@/shared/api'
import { isInApp } from '@/shared/bridge'

import { SCOPE_LEVELS, type AccountScope } from '../model/scope'

import { buildAccountScope } from './merchant-dummy'
import { fetchAccountAccess, serverFeaturesSchema } from './merchant-features-api'

const accountScopeSchema = z.object({
  displayName: z.string().min(1).nullable(),
  levels: z.array(z.enum(SCOPE_LEVELS)).min(1),
  merchantCount: z.number().int().min(0),
  paymentTypes: z.array(z.number().int()),
  features: serverFeaturesSchema,
  paymentRequestAllowed: z.boolean(),
  prepayAllowed: z.boolean(),
}) satisfies z.ZodType<AccountScope>

/**
 * 계정 범위(단계·가맹점 수·결제 유형·기능 상태·계정 권한). 계정 종류와 상관없이 같은 모양이다.
 * 계정 권한·이름·가맹점 수·결제 요청 기능 상태(문자·카카오톡·키인)·결제 유형은 실제 서버 값이고(`fetchAccountAccess`) 나머지는 더미다.
 * TODO(서버 계약): 범위 API가 생기면 이 값도 같은 이름으로 그 응답에 들어온다(서버와 합의 2026-12-22). 그때 몸통을
 * `apiJson('/api/...', accountScopeSchema, { signal })` 한 줄로 바꾸고 `buildAccountScope`(merchant-dummy.ts)와
 * `merchant-features-api.ts`의 `fetchAccountAccess`를 지운다.
 * 더미는 지연 0(메뉴 목록·전체메뉴 머리는 이 응답까지 스켈레톤이다).
 */
export async function fetchAccountScope(signal?: AbortSignal): Promise<AccountScope> {
  const dummy = dummyResponse(accountScopeSchema, buildAccountScope, { signal, delayMs: 0 })
  // 앱 밖 개발 브라우저의 가짜 토큰은 서버가 401로 끊어 모든 탭이 빈 화면이 된다. 그때만 시나리오 값을 그대로 쓴다(운영 빌드에서는 빠진다).
  if (import.meta.env.DEV && !isInApp()) return dummy
  const [scope, access] = await Promise.all([dummy, fetchAccountAccess(signal)])
  return { ...scope, ...access, features: { ...scope.features, ...access.features } }
}
