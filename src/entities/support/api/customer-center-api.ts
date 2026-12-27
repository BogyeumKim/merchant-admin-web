import { z } from 'zod'

import { apiJson, dummyResponse } from '@/shared/api'
import { isInApp } from '@/shared/bridge'

/**
 * 고객센터 연락처: `GET /api/customer-center`. 정해지지 않은 값은 빠지고, 화면은 그 줄을 숨긴다.
 * 모양이 틀린 값도 없는 것으로 본다. 카카오 채널(호스트가 정확히 pf.kakao.com)이 아닌 주소로는 보내지 않는다.
 */
export const customerCenterSchema = z.object({
  phone: z
    .string()
    .regex(/^\d[\d-]{2,19}$/)
    .optional()
    .catch(undefined),
  /** 화면에 그대로 보일 운영 시간 문구. */
  hours: z.string().optional().catch(undefined),
  kakaoChannelUrl: z.string().startsWith('https://pf.kakao.com/').optional().catch(undefined),
})
export type CustomerCenter = z.infer<typeof customerCenterSchema>

export function fetchCustomerCenter(signal?: AbortSignal): Promise<CustomerCenter> {
  // 앱 밖 개발 브라우저의 가짜 토큰은 서버가 401로 끊어 전체메뉴가 빈 화면이 된다(`fetchAccountScope`와 같은 이유).
  if (import.meta.env.DEV && !isInApp()) {
    return dummyResponse(customerCenterSchema, () => ({ phone: '0000-0000' }), { signal })
  }
  return apiJson('/api/customer-center', customerCenterSchema, { signal })
}
