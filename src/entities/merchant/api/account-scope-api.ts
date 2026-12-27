import { z } from 'zod'

import { dummyResponse } from '@/shared/api'
import { isInApp } from '@/shared/bridge'

import { SCOPE_LEVELS, type AccountScope } from '../model/scope'

import { buildAccountScope } from './merchant-dummy'
import { fetchAccountAccess, launchFeaturesSchema, serverFeaturesSchema } from './merchant-features-api'

const accountScopeSchema = z.object({
  displayName: z.string().min(1).nullable(),
  levels: z.array(z.enum(SCOPE_LEVELS)).min(1),
  merchantCount: z.number().int().min(0),
  paymentTypes: z.array(z.number().int()),
  features: serverFeaturesSchema,
  paymentRequestAllowed: z.boolean(),
  prepayAllowed: z.boolean(),
  launchFeatures: launchFeaturesSchema,
}) satisfies z.ZodType<AccountScope>

/**
 * 계정 범위(단계·가맹점 수·결제 유형·기능 상태·계정 권한). 계정 종류와 상관없이 같은 모양이다.
 * 탐색 단계(`levels`)만 더미이고 나머지는 실제 서버 값이다(`fetchAccountAccess`).
 * TODO(서버 계약): 범위 API가 생기면 이 값도 같은 이름으로 그 응답에 들어온다(서버와 합의 2026-12-22). 그때 몸통을
 * `apiJson('/api/...', accountScopeSchema, { signal })` 한 줄로 바꾸고 `buildAccountScope`(merchant-dummy.ts)와
 * `merchant-features-api.ts`의 `fetchAccountAccess`를 지운다.
 * 더미는 지연 0(메뉴 목록·전체메뉴 머리는 이 응답까지 스켈레톤이다).
 */
export async function fetchAccountScope(signal?: AbortSignal): Promise<AccountScope> {
  // 앱 밖 개발 브라우저의 가짜 토큰은 서버가 401로 끊어 모든 탭이 빈 화면이 된다. 그때만 시나리오 값을 그대로 쓴다(운영 빌드에서는 빠진다).
  if (import.meta.env.DEV && !isInApp()) {
    return dummyResponse(accountScopeSchema, buildAccountScope, { signal, delayMs: 0 })
  }
  const access = await fetchAccountAccess(signal)
  // 운영 빌드에는 상위 단계(그룹·딜러 …) 자료가 없다. 실제 가맹점 검색으로 고를 수 있는 가맹점 단계만 둔다.
  return { ...access, levels: import.meta.env.PROD ? ['mid'] : buildAccountScope().levels }
}
