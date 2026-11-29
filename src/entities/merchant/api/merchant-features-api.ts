import { z } from 'zod'

import { dummyResponse } from '@/shared/api'

import { FEATURE_STATUSES, type MerchantFeatureAccess } from '../model/feature-access'

const featureStatusSchema = z.enum(FEATURE_STATUSES)

export const merchantFeatureAccessSchema = z.object({
  merchants: z.array(
    z.object({
      sms: featureStatusSchema,
      kakao: featureStatusSchema,
    }),
  ),
}) satisfies z.ZodType<MerchantFeatureAccess>

/**
 * 더미 값: 가맹점 두 곳인 그룹 계정으로 `resolveFeatureStatus`의 우선순위가 화면에 드러나게 골랐다.
 * - sms: available + suspended → `available`(하나라도 쓰면 사용 가능)
 * - kakao: notSubscribed + suspended → `suspended`(중지가 미신청보다 우선)
 * 기능이 두 개라 화면에는 상태가 두 가지까지만 보인다. `notSubscribed` 안내 시트를 보려면 kakao를 둘 다 `notSubscribed`로 바꾼다.
 */
const DUMMY_ACCESS: MerchantFeatureAccess = {
  merchants: [
    { sms: 'available', kakao: 'notSubscribed' },
    { sms: 'suspended', kakao: 'suspended' },
  ],
}

/**
 * 서버 계약이 정해지면 `apiJson('/api/...', merchantFeatureAccessSchema, { signal })`로 바꾼다.
 * 지연 0: 메뉴 목록은 이 값 없이 그리지 않으므로(흐림 여부가 바뀌어 보임) 더미에서 빈 화면을 만들지 않는다.
 */
export function fetchMerchantFeatureAccess({ signal }: { signal?: AbortSignal } = {}): Promise<MerchantFeatureAccess> {
  return dummyResponse(merchantFeatureAccessSchema, () => DUMMY_ACCESS, { signal, delayMs: 0 })
}
