import { ApiError } from '@/shared/api'

import { buildMerchantPage } from './merchant-dummy'

/**
 * 가맹점 상세 더미. 목록 더미(`buildMerchantPage`)에서 MID가 정확히 같은 가맹점을 찾는다(같은 시나리오·같은 값).
 * 목록 더미 파일을 고치지 않으려고 따로 둔다. 서버가 생기면 지운다.
 */
export function buildMerchantDetail(mid: string) {
  const { items } = buildMerchantPage({ keyword: mid, cursor: null, size: 50 })
  const found = items.find((item) => item.merchantId === mid)
  if (!found) throw new ApiError({ status: 404, code: 'MERCHANT_NOT_FOUND' })
  return {
    merchantId: found.merchantId,
    merchantName: found.merchantName,
    status: found.status,
    paymentType: found.paymentType,
    features: found.features,
  }
}
