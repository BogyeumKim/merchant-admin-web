import { ApiError } from '@/shared/api'
import { isItemId } from '@/shared/lib/item-id'

import type { MyFeatures } from '../model/feature-status'
import type { AccountPermissions } from '../model/scope'

import { fetchMerchants, MERCHANT_LIST_MAX_SIZE } from './merchant-list-api'

/**
 * 가맹점 한 곳의 상세(전체메뉴 > 가맹점 정보). 상호·MID·상태·결제 유형·결제 서비스 상태만 받는다.
 * 사업자번호·연락처·계좌 원문은 화면에 두지 않으므로 받지도 않는다. 정산 정보(주기·계좌 마스킹)는 서버 계약 뒤에 더한다.
 * 모양은 MID 계정용 `me/features` 응답에서 계정 권한을 뺀 것이다(가맹점 하나의 기능 상태).
 */
export type MerchantDetail = Omit<MyFeatures, keyof AccountPermissions>

/**
 * 서버에 가맹점 상세 API가 없어(서버 결정: 새 화면 API는 디자인 결정 뒤) 가맹점 검색 결과의 같은 필드로 상세를 만든다.
 * MID로 검색(MID 앞부분 일치)해 정확히 같은 MID를 고른다. 범위 밖·없는 MID는 404 `MERCHANT_NOT_FOUND`.
 * MID는 주소에서 오므로 모양(`isItemId`)이 틀리면 검색하지 않고 같은 404로 끝낸다(상세 API가 생기면 경로에 들어간다).
 */
export async function fetchMerchant(mid: string, signal?: AbortSignal): Promise<MerchantDetail> {
  if (!isItemId(mid)) throw new ApiError({ status: 404, code: 'MERCHANT_NOT_FOUND' })
  const page = await fetchMerchants({ keyword: mid }, { cursor: null, size: MERCHANT_LIST_MAX_SIZE }, signal)
  const found = page.items.find((item) => item.merchantId === mid)
  if (!found) throw new ApiError({ status: 404, code: 'MERCHANT_NOT_FOUND' })
  return {
    merchantId: found.merchantId,
    merchantName: found.merchantName,
    status: found.status,
    paymentType: found.paymentType,
    features: found.features,
  }
}
