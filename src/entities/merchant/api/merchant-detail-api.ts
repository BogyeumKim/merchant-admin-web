import { z } from 'zod'

import { ApiError, apiJson } from '@/shared/api'
import { isItemId } from '@/shared/lib/item-id'

import { MERCHANT_STATUSES } from '../model/feature-status'

import { fetchMerchants, MERCHANT_LIST_MAX_SIZE, type MerchantListItem } from './merchant-list-api'

/** 없는 값은 빠져서 온다. 사업자등록번호·대표자는 서버가 가린 값이고, 전화·이메일·주소는 받지 않는다. */
const merchantProfileSchema = z.object({
  merchantId: z.string(),
  merchantName: z.string().optional(),
  status: z.enum(MERCHANT_STATUSES),
  paymentType: z.number().int().optional(),
  terminalNo: z.string().optional(),
  businessType: z.string().optional(),
  /** 최대 할부 개월. 0이면 일시불만. */
  maxInstallmentMonths: z.number().int().nonnegative().optional(),
  maskedBusinessNumber: z.string().optional(),
  maskedRepresentative: z.string().optional(),
})

/** 가맹점 한 곳의 상세(전체메뉴 > 가맹점 정보): 기본 정보 + 결제 서비스 상태. */
export type MerchantDetail = z.infer<typeof merchantProfileSchema> & Pick<MerchantListItem, 'features'>

const notFound = () => new ApiError({ status: 400, code: 'MERCHANT_NOT_FOUND' })

/**
 * 상세 응답에는 결제 서비스 상태가 없어 가맹점 검색 결과에서 함께 가져온다(MID 앞부분 일치 검색에서 정확히 같은 MID).
 * 범위 밖·없는 MID는 400 `MERCHANT_NOT_FOUND`. MID는 주소에서 오므로 모양이 틀리면 요청하지 않는다.
 */
export async function fetchMerchant(mid: string, signal?: AbortSignal): Promise<MerchantDetail> {
  if (!isItemId(mid)) throw notFound()
  const [profile, page] = await Promise.all([
    apiJson(`/api/merchants/${encodeURIComponent(mid)}`, merchantProfileSchema, { signal }),
    fetchMerchants({ keyword: mid }, { cursor: null, size: MERCHANT_LIST_MAX_SIZE }, signal),
  ])
  const found = page.items.find((item) => item.merchantId === mid)
  if (!found) throw notFound()
  return { ...profile, features: found.features }
}
