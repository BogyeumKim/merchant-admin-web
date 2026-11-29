import { z } from 'zod'

import { FEATURE_STATUSES, type MerchantFeatureAccess } from '../model/feature-access'

const featureStatusSchema = z.enum(FEATURE_STATUSES)

/** 서버 계약이 정해지면 `apiJson('/api/...', merchantFeatureAccessSchema, { signal })`로 바꾼다. */
export const merchantFeatureAccessSchema = z.object({
  merchants: z.array(
    z.object({
      sms: featureStatusSchema,
      kakao: featureStatusSchema,
      cashReceipt: featureStatusSchema,
    }),
  ),
}) satisfies z.ZodType<MerchantFeatureAccess>

/** 더미 값: 세 가지 상태가 모두 화면에 보이도록 골랐다. */
const DUMMY_ACCESS: MerchantFeatureAccess = {
  merchants: [{ sms: 'available', kakao: 'notSubscribed', cashReceipt: 'suspended' }],
}

export function fetchMerchantFeatureAccess(): Promise<MerchantFeatureAccess> {
  return Promise.resolve(merchantFeatureAccessSchema.parse(DUMMY_ACCESS))
}
